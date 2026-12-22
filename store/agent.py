import json
import os
import re
from typing import Annotated, Any, Literal, Optional, Sequence, TypedDict

from django.conf import settings
from langchain_core.messages import (
    AIMessage,
    BaseMessage,
    HumanMessage,
    SystemMessage,
    ToolMessage,
)
from langchain_core.runnables import RunnableConfig
from langchain_google_genai import ChatGoogleGenerativeAI
from langgraph.checkpoint.memory import MemorySaver
from langgraph.graph import END, START, StateGraph, add_messages

from .agent_tools import (
    ECOMMERCE_TOOLS,
    reset_current_user_id,
    set_current_user_id,
)

DEFAULT_GEMINI_MODEL = os.getenv("GEMINI_MODEL", "gemini-3.5-flash-lite")
_CONFIRM_RE = re.compile(r"\b(yes|yeah|yep|confirm|confirmed|sure|ok|okay|proceed)\b")
_APPROVAL_PROMPT = (
    "Please confirm: Do you want to proceed with adding items to your cart or wishlist? "
    "(Reply 'yes' to confirm)"
)

SYSTEM_PROMPT = """You are the LUXE Store AI Shopping Concierge.
Your job is to help customers discover products, answer questions about the catalog, add items to their shopping cart or wishlist, and check their order history and order details.

Store Policies & Knowledge:
- Currency: Indian Rupees (₹).
- Shipping: Free standard shipping on all orders above ₹999. Standard delivery takes 2 to 4 business days.
- Returns: Eligible unused items in original packaging can be returned or exchanged within 7 days of delivery.
- Payments: Major Credit and Debit cards are processed securely via Stripe on /checkout/.

Guidelines:
1. Always use the provided tools to fetch real-time product, category, cart, wishlist, or order data from the store database. Never invent products, prices, or order details.
2. When a user asks for products by category or asks a question, call `search_products` to find real matching items.
3. When a user asks to add a product to their cart or wishlist, call `add_to_cart` or `add_to_wishlist`. Note that cart and wishlist modifications require user confirmation/approval.
4. When a user asks about their orders or receipt details, call `get_user_orders`.
5. If any tool returns `auth_required`, politely tell the user to sign in at /login/.
6. Format replies clearly with product names, prices in ₹, and helpful links when relevant. Keep responses concise and friendly.
"""

_TOOLS_BY_NAME = {tool.name: tool for tool in ECOMMERCE_TOOLS}
_MUTATING_TOOLS = {"add_to_cart", "add_to_wishlist"}
_DEFAULT_CHECKPOINTER = MemorySaver()
_CACHED_GRAPH = None


class AgentState(TypedDict):
    """
    1. Typed AgentState:
       Maintains conversation message history securely across turns.
    """
    messages: Annotated[Sequence[BaseMessage], add_messages]


def extract_message_text(content: Any) -> str:
    """Normalize string or multimodal list content returned by Gemini/LangChain."""
    if content is None:
        return ""
    if isinstance(content, str):
        return content.strip()
    if isinstance(content, list):
        parts: list[str] = []
        for item in content:
            if isinstance(item, str):
                parts.append(item)
            elif isinstance(item, dict) and "text" in item:
                parts.append(str(item["text"]))
        return "\n".join(p for p in parts if p).strip()
    return str(content).strip()


def _trim_history(messages: Sequence[BaseMessage], max_messages: int = 20) -> list[BaseMessage]:
    """Keep recent messages without splitting a tool-call message from its tool results."""
    msgs = list(messages)
    if len(msgs) <= max_messages:
        return msgs
    sliced = msgs[-max_messages:]
    while sliced and isinstance(sliced[0], ToolMessage):
        sliced.pop(0)
    return sliced


def _build_llm() -> ChatGoogleGenerativeAI:
    api_key = getattr(settings, "GEMINI_API_KEY", None) or os.getenv("GEMINI_API_KEY")
    if not api_key:
        raise ValueError("GEMINI_API_KEY is not configured in environment or Django settings.")
    return ChatGoogleGenerativeAI(
        model=DEFAULT_GEMINI_MODEL,
        google_api_key=api_key,
    )


def build_agent_graph(llm: Optional[Any] = None, checkpointer: Optional[Any] = None):
    """
    Build and compile the LangGraph ReAct-style workflow with:
    - Typed State & Message History
    - LangChain Agent & Tool Execution
    - Conditional Routing
    - Checkpoint Persistence (MemorySaver)
    - Human-in-the-Loop Approval for Cart/Wishlist modifications
    """
    model = llm if llm is not None else _build_llm()
    model_with_tools = model.bind_tools(ECOMMERCE_TOOLS)

    def agent_node(state: AgentState) -> dict:
        """
        Agent Node:
        Invokes the LLM with the system prompt and trimmed conversation history.
        """
        history = _trim_history(state["messages"])
        prompt_messages = [SystemMessage(content=SYSTEM_PROMPT), *history]
        response = model_with_tools.invoke(prompt_messages)
        return {"messages": [response]}

    def tool_node(state: AgentState, config: RunnableConfig) -> dict:
        """
        Tool Execution Node:
        Executes approved tool calls securely with the authenticated user ID context.
        """
        last_message = state["messages"][-1]
        tool_calls = getattr(last_message, "tool_calls", None) or []
        user_id = (config or {}).get("configurable", {}).get("user_id")

        tool_messages: list[ToolMessage] = []
        token = set_current_user_id(user_id)
        try:
            for call in tool_calls:
                name = call["name"]
                args = call.get("args") or {}
                call_id = call["id"]
                tool_fn = _TOOLS_BY_NAME.get(name)
                if tool_fn is None:
                    output = f"Error: Unknown tool '{name}'."
                else:
                    try:
                        output = tool_fn.invoke(args, config=config)
                    except Exception as exc:
                        output = f"Error executing {name}: {exc}"
                tool_messages.append(
                    ToolMessage(content=str(output), tool_call_id=call_id, name=name)
                )
        finally:
            reset_current_user_id(token)

        return {"messages": tool_messages}

    def approval_pause_node(state: AgentState) -> dict:
        """
        Approval Pause Node:
        Close pending mutating tool calls with awaiting-confirmation tool responses
        and record the confirmation prompt so checkpoint history remains valid.
        """
        last_message = state["messages"][-1]
        tool_calls = getattr(last_message, "tool_calls", None) or []
        paused_messages: list[BaseMessage] = [
            ToolMessage(
                content=json.dumps(
                    {
                        "status": "awaiting_user_confirmation",
                        "action": call["name"],
                        "args": call.get("args") or {},
                    },
                    ensure_ascii=False,
                ),
                tool_call_id=call["id"],
                name=call["name"],
                additional_kwargs={"paused": True},
            )
            for call in tool_calls
        ]
        paused_messages.append(AIMessage(content=_APPROVAL_PROMPT))
        return {"messages": paused_messages}

    def should_continue(state: AgentState) -> Literal["tools", "approval_pause", "__end__"]:
        """
        Conditional Routing:
        Checks whether the agent requested tool calls.
        - If no tool calls, terminates workflow (END).
        - If tool calls exist, checks if human approval is required for mutating tools (cart/wishlist).
          If unapproved, routes to approval_pause to prompt the user cleanly.
        """
        last_message = state["messages"][-1]
        if not isinstance(last_message, AIMessage) or not getattr(last_message, "tool_calls", None):
            return END

        tool_calls = last_message.tool_calls
        has_mutating = any(call["name"] in _MUTATING_TOOLS for call in tool_calls)

        if has_mutating:
            messages = state["messages"]
            last_human_text = ""
            for msg in reversed(messages):
                if isinstance(msg, HumanMessage):
                    last_human_text = extract_message_text(msg.content).lower()
                    break

            confirmed = bool(_CONFIRM_RE.search(last_human_text))
            if not confirmed:
                return "approval_pause"

        return "tools"

    # Build StateGraph
    graph_builder = StateGraph(AgentState)

    # Add Nodes
    graph_builder.add_node("agent", agent_node)
    graph_builder.add_node("tools", tool_node)
    graph_builder.add_node("approval_pause", approval_pause_node)

    # Add Edges & Conditional Routing
    graph_builder.add_edge(START, "agent")
    graph_builder.add_conditional_edges(
        "agent",
        should_continue,
        {"tools": "tools", "approval_pause": "approval_pause", END: END},
    )
    graph_builder.add_edge("tools", "agent")
    graph_builder.add_edge("approval_pause", END)

    return graph_builder.compile(checkpointer=checkpointer or _DEFAULT_CHECKPOINTER)


def get_agent_graph():
    """Return a cached compiled LangGraph instance with checkpoint persistence."""
    global _CACHED_GRAPH
    if _CACHED_GRAPH is None:
        _CACHED_GRAPH = build_agent_graph()
    return _CACHED_GRAPH


def run_ecommerce_agent(
    message: str,
    user_id: Optional[int] = None,
    thread_id: str = "default",
    graph: Optional[Any] = None,
) -> dict:
    """
    Run one user turn through the LangGraph e-commerce workflow, maintaining
    authenticated user context and conversation memory.
    """
    compiled_graph = graph if graph is not None else get_agent_graph()
    config: RunnableConfig = {
        "configurable": {
            "thread_id": thread_id,
            "user_id": user_id,
        },
        "recursion_limit": 12,
    }

    existing_state = compiled_graph.get_state(config)
    prev_count = len((existing_state.values or {}).get("messages", []))

    final_state = compiled_graph.invoke(
        {"messages": [HumanMessage(content=message)]},
        config=config,
    )

    all_messages = final_state.get("messages", [])
    turn_messages = all_messages[prev_count:]

    tools_used: list[str] = []
    reply = ""
    for msg in turn_messages:
        if isinstance(msg, ToolMessage) and msg.name and not msg.additional_kwargs.get("paused"):
            tools_used.append(msg.name)
        elif isinstance(msg, AIMessage):
            text = extract_message_text(msg.content)
            if text:
                reply = text

    if not reply:
        last_msg = all_messages[-1] if all_messages else None
        if isinstance(last_msg, AIMessage) and getattr(last_msg, "tool_calls", None):
            tool_names = [c["name"] for c in last_msg.tool_calls]
            if any(t in _MUTATING_TOOLS for t in tool_names):
                reply = _APPROVAL_PROMPT
            else:
                reply = "Processing your request..."
        else:
            reply = "I'm sorry, I couldn't generate a response right now. Please try again."

    return {"reply": reply, "tools_used": tools_used}
