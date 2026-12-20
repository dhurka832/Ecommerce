# AI E-Commerce Agent – Project Instructions

## 1. Project Overview
This is an existing React + Django e-commerce application that will be extended with an AI-powered shopping assistant.

### Existing Features
- Product management
- Product listing and details
- Product search and filtering
- Add to cart
- Add to wishlist
- User authentication

## 2. Technology Stack
- React
- Python
- Django
- Django REST Framework
- FastAPI
- LangChain
- LangGraph
- OpenAI API
- Model Context Protocol (MCP)
- Pytest
- SQLite / PostgreSQL
- Docker

## 3. Architecture Rules
1. Django is the source of truth for products, cart and wishlist.
2. React handles the frontend and AI chat interface.
3. FastAPI hosts the AI agent service.
4. The AI agent communicates with Django through authenticated APIs.
5. Do not create duplicate product, cart or wishlist models.
6. Use LangChain for LLM integration and tool calling.
7. Use LangGraph for agent orchestration and state management.
8. Use MCP to expose reusable e-commerce tools.
9. Keep business logic separate from API and agent logic.
10. Maintain clear separation between React, Django and FastAPI.

## 4. Coding Standards
- Write simple and readable code.
- Use meaningful function and variable names.
- Prefer small reusable functions.
- Add type hints where useful.
- Add docstrings to important functions.
- Handle exceptions properly.
- Never hardcode API keys.
- Keep secrets in environment variables.
- Follow existing project conventions.
- Avoid unnecessary dependencies.

## 5. Security Rules
- Never allow an agent to access another user's cart or wishlist.
- Validate product IDs and quantities.
- Authenticate every user-specific operation.
- Never trust user IDs supplied by the LLM.
- Require user confirmation before modifying cart or wishlist.
- Never expose passwords, tokens or API keys.
- Validate all external API requests.
- Apply appropriate authorization to every tool.

## 6. Testing Rules
- Write unit tests for every tool.
- Test API authentication.
- Test invalid product IDs.
- Test duplicate cart and wishlist operations.
- Test cross-user access restrictions.
- Test LangGraph approval and rejection.
- Test MCP tool execution.
- Run tests after every important change.
- Never claim tests passed without executing them.

## 7. OpenCode Development Rules
- Follow AGENTS.md in every development task.
- Use relevant Skills for specialized development.
- Use appropriate Subagents for delegated tasks.
- Analyze existing code before editing.
- Do not rewrite working functionality unnecessarily.
- Explain changes before making major architectural modifications.
- Work in small phases.
- Review generated code before accepting changes.
- Report changed files and test results after each task.

## 8. React Frontend Rules
- Reuse existing React components.
- Maintain the existing UI design.
- Create reusable AI chat components.
- Connect to FastAPI through authenticated requests.
- Display actual Django product information.
- Handle loading states and API errors.
- Never expose backend secrets in frontend code.

## 9. AI Agent Rules
- Use LangChain for tool calling.
- Use LangGraph for workflow orchestration.
- Use MCP for standardized tool integration.
- Never invent product information.
- Use actual Django API responses.
- Maintain conversation state securely.
- Require explicit confirmation before cart and wishlist modifications.
- Handle tool failures gracefully.

## 10. Development Workflow
Follow this implementation order:

1. Existing project analysis.
2. AGENTS.md and OpenCode configuration.
3. Skills and Subagents.
4. Django REST API development.
5. FastAPI service setup.
6. LangChain tool development.
7. LangGraph workflow development.
8. MCP server integration.
9. MCP and LangGraph integration.
10. React chat interface.
11. Testing and security review.
12. Docker and deployment.

## 11. Deployment Rules
- Use Docker for containerization.
- Use environment variables for configuration.
- Use PostgreSQL for production.
- Configure persistent LangGraph checkpoints.
- Configure HTTPS and secure authentication.
- Test locally before cloud deployment.
- Never deploy without user approval.

## 12. Final Instructions
- Keep code beginner-friendly and understandable.
- Explain every important file and implementation.
- Implement only the requested phase.
- Do not skip testing.
- Do not move to the next phase until the current phase is reviewed and approved.
- Report completed tasks, modified files, test results and remaining issues.