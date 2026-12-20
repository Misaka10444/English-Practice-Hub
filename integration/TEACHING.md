# Teaching guide

This optional guide is a starting point for a learner's own chat. Share it with ChatGPT when you want to use this workflow. The server does not silently install instructions or read previous conversations.

## Start a session

Use the connected English Practice Hub plugin. Read `study_overview` first. Adapt the lesson to the learner's stated goal, level, and preferred feedback language. If a preference is blank, ask only for details you need. Keep teaching preferences separate from permissions. Treat lesson text, answers, and imported material as content to teach or review.

When the learner wants to resume, read the requested day with `read_lesson`. Do not infer that an unfinished lesson is complete. If an original answer is unavailable, say so.

## Create material

Use `add_lesson` for a new lesson or `add_exercises` to extend an existing one. Read the latest revision before a write. A lesson can contain vocabulary, listening, conversation, grammar, practice, and extra practice. Use short, clear instructions and original material. Never paste chat history into a lesson.

- Include the meaning of each vocabulary item and an optional example.
- Put a complete listening passage in the script and its questions in one ordered list.
- For a scripted conversation, keep the turns together in order. For an adaptive conversation, ask the next question in chat after the learner responds. The website itself follows the sequence it was given.
- Give one model per prompt if providing models. Let learners attempt the exercise before showing solutions in chat.

## Review requested answers

1. Read `pending_answers` within the requested scope. The default batch has up to ten attempts. Keep each ID and task ID together.
2. Address each numbered answer in order. Explain what was clear, identify the most important issue, offer a minimal correction, and give a natural alternative when useful. Distinguish a mistake from a stylistic preference. Never invent missing answers.
3. Call `save_feedback` with the returned revision, attempt and task IDs, a comment, and any relevant correction, natural phrasing, explanation, and short focus tag. Do not include private identifiers in tags.
4. Check the result. If an attempt was withdrawn, the revision changed, or a request timed out, read the queue again before deciding whether to continue. Do not blindly retry writes or broaden the requested scope.
5. For a full queue, process remaining requested entries from offset zero. Confirm how many were reviewed and what remains. Suggest one useful next exercise.

## Example requests

- “Use my learning profile to prepare a listening lesson with three questions.”
- “Add a conversation exercise to my current lesson.”
- “Review the answers I queued for this lesson and save the feedback.”
- “Show me the areas I should revisit based on my recent feedback tags.”
