# Task priority

Tasks are automatically scored as **high**, **normal**, or **low** by `ruleBasedPriority` in `scoring.ts`. The score considers due dates, overdue status, urgent or deferrable wording, the task's original stored priority, matching upcoming agenda events, and delegation. Low-priority tasks appear in **Can push back**.

Tasks have no foreign keys to calendar events or delegations. Calendar and delegation matching therefore uses matching titles or phrases. A task whose category is `Delegated` is also treated as delegated. Quick Delegation currently keeps its entries only in local component state, so it does not persist delegations for the scorer; future persisted delegations can be passed through `PriorityContext`.

The manual choice is stored in the nullable Supabase column `tasks.priority_override` (`high`, `normal`, or `low`). It always takes precedence. Setting it back to `NULL` restores automatic scoring. The original `tasks.priority` column is unchanged.

To use an AI scorer, replace `taskPriorityScorer` with another `TaskPriorityScorer`. Manual overrides are applied separately by `effectivePriority`, so they continue to win. An asynchronous AI service should cache its results and return the cached score (or the rule-based score while waiting).
