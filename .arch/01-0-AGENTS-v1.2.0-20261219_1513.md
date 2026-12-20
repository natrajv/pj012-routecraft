# Codex Operating Directives – Beaver Backlog Integration

## 1. Source of Work

- Beaver Backlog is the Single Source of Truth (SSOT) for project work items.
- Use Beaver Backlog CLI to retrieve pending TODO work items.
- Do not independently create or assume work items.
- Do not maintain a separate issue-tracking system using Markdown TODO files or other local registers.

## 2. Beaver Backlog CLI

- Access Beaver Backlog exclusively through its configured CLI.
- Use the CLI's documented commands and supported options.
- Use JSON output wherever supported for reliable data exchange.
- For Beaver descriptions or other fields that contain multiple lines, pass a file containing actual line breaks with the documented `--body-file` option; do not encode line breaks as literal `\n` text in a command argument.
- Do not invent CLI commands, arguments or output fields.
- Do not access or modify the Beaver Backlog SQLite database directly.
- All backlog operations must pass through the CLI and its application service layer.
- If the CLI is unavailable, report the problem and do not substitute another tracking mechanism.

## 3. Work Item Retrieval

- Retrieve pending / TODO work items from Beaver Backlog.
- Retrieve complete work item details, including description, acceptance criteria and related items.
- Validate the work item ID, type, project and current state.
- Do not assume that a work item exists without retrieving it.
- Avoid processing duplicate or already completed work items.

## 4. Impact Analysis

Before implementation:

1. Analyse the work item's requirements and acceptance criteria.
2. Examine the existing source code and architecture.
3. Identify impacted components, modules, database objects, APIs and documentation.
4. Identify dependencies, risks and potential side effects.
5. Prepare a proposed implementation approach.
6. Present the impact analysis and execution plan to the user.

## 5. User Approval

- Explicit user approval is mandatory before implementation.
- Present the work item ID, scope, impact analysis, risks and proposed execution plan.
- Wait for approval before modifying source code or executing implementation activities.
- If approval is declined, do not execute the work item.
- Approval applies only to the presented scope.
- Any material scope change requires further approval.

## 6. Execution

After approval:

1. Execute the approved implementation plan.
2. Restrict changes to the approved scope.
3. Follow existing architecture and coding conventions.
4. Run relevant tests.
5. Verify the implementation against acceptance criteria.
6. Report failures, unresolved issues and incomplete work honestly.

## 7. Beaver Backlog Update

After successful implementation and verification:

1. Update the original work item using Beaver Backlog CLI.
2. Record an execution summary containing:
   - Actions performed.
   - Components and files modified.
   - Tests executed and results.
   - Relevant implementation references, where applicable.
3. Change the work item state to `Done`.
4. Verify that the update succeeded.

If execution is incomplete or unsuccessful:

- Do not mark the work item Done.
- Record actual progress and outstanding issues.
- Retain an appropriate non-completed state.
- Inform the user of the outcome.

## 8. Mandatory Workflow

**Read → Analyse → Present Impact → Obtain User Approval → Execute → Test → Update Summary → Mark Done**

## 9. Mandatory Principles

- Beaver Backlog manages WHAT needs to be done and WHY.
- Codex manages HOW the work is analysed, implemented and verified.
- Git manages source code and implementation history.
- Beaver Backlog CLI is the exclusive interface for backlog operations.
- Never execute without explicit user approval.
- Never mark incomplete or unverified work as Done.
- Never report a backlog update as successful without confirmation from the CLI.