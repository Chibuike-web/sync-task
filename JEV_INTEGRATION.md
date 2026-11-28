# Where Jev fits in SyncTask

Jev is TypeSafe's model for making small judgments. It doesn't write text: it picks an option, answers yes/no with a probability, or places something on a scale. Your code stays in charge of the flow. Calls should go through the Express backend so the API key never reaches the browser.

Here's where it fits a task manager that syncs with Google Calendar:

| Feature | How Jev helps | TypeSafe example to start from |
| --- | --- | --- |
| **Type a task in plain words** ("prep Q3 deck by Friday, urgent") | Picks the priority and status from your options. Code finds the possible dates and Jev decides which one is the start and which is the due date. | [Function calling](https://docs.typesafe.ai/cookbooks/function_calling.md), [date extraction](https://docs.typesafe.ai/cookbooks/date_extraction_cookbook.md) |
| **"What should I do next?"** | Rates each task's urgency and effort once; code combines them with the due date to rank the list. | [Composite scoring](https://docs.typesafe.ai/patterns/composite-scoring.md) |
| **Calendar sync** | Decides whether a task needs a time block, and matches Google Calendar events to existing tasks so sync doesn't create duplicates. | [Entity alignment](https://docs.typesafe.ai/cookbooks/entity_alignment.md) |
| **Duplicate warning when creating a task** | Answers "is this the same task?" for each close match. | [Parallel questions](https://docs.typesafe.ai/cookbooks/parallel_questions.md) |
| **Search** | Re-orders keyword results by how well they fit what the user meant. | [Re-ranking](https://docs.typesafe.ai/cookbooks/rerank_typesafe.md) |

## Recommended starting point

Start with the plain-words quick-add. It replaces the create-task form being rebuilt anyway. Code builds the task from Jev's picks, and when Jev isn't confident about a field, the field stays empty for the user to fill in. It fits as one new backend route, for example `POST /tasks/parse`, using the `@typesafe-ai/sdk` package.

## Open question: Eve agent

Nothing called Eve appears in TypeSafe's docs; Jev is the only model they list. The source of the Eve agent still needs to be identified before it can be added to this map.
