# English Practice Hub

[![License: Personal noncommercial](badges/license.svg)](LICENSE) [![Source: Available](badges/source.svg)](NOTICE) [![Commercial use: Permission required](badges/commercial.svg)](LICENSE)

Build English lessons from material you choose. Write an answer, get feedback, and try again. Each attempt stays in your history alongside its corrections, so you can see how your English changes over time.

Both editions start with an empty journal. The interface defaults to English (US) and supports four additional languages.

## Choose an edition

| | Standalone | ChatGPT integration (development preview) |
| --- | --- | --- |
| Where it runs | Static website or local server | Your own private ChatGPT Site |
| Storage | Current browser profile | Site database scoped to the signed-in learner |
| Teaching | Self-study or file exchange with a reviewer | Ask ChatGPT to prepare lessons and review queued answers through the Site plugin |
| Setup | No account or build step | Eligible ChatGPT account, private Site, and plugin connection |

**This branch adds a private Site template.** The integration has passed local tests with simulated identities. Live deployment and plugin installation have not yet been verified. Running the static files alone does not connect ChatGPT.

### ChatGPT edition

Follow the [private setup guide and installation prompt](integration/SETUP.md), then use the [teaching guide](integration/TEACHING.md) to tailor the workflow. Set your own goals, practice on the Site, and ask ChatGPT to review selected attempts. The plugin exposes queued answers and keeps saved-only responses and drafts out of its results.

The Site and the plugin use the same journal. After a change in ChatGPT, return to the Site and select **Refresh**. Wait for **Synced with your Site** before requesting a review. Invoking the plugin starts the teaching workflow. There is no automatic background grading.

### Standalone quick start

Download or clone this repository. If you have Python 3 installed, run this command from the project directory.

```sh
python -m http.server 8000 --bind 127.0.0.1 --directory docs
```

Open [English Practice Hub on your computer](http://127.0.0.1:8000/). Use the same browser profile and address each time to return to your journal. If you prefer another static web server, serve the `docs` directory.

The interface starts in **English (US)**. Use the language menu to switch to Simplified Chinese, Japanese, Spanish, or French. Your lessons, answers, and feedback stay in the language you wrote them in.

## Build a lesson

Select **New lesson**, give it a title, and choose **Add exercise**. You can combine several kinds of practice in one lesson.

| Exercise | What you can do |
| --- | --- |
| Vocabulary | Collect words and phrases, record pronunciation and meaning, and write your own sentences. |
| Listening | Play a passage at different speeds, answer several questions, and open the transcript when you need it. |
| Conversation | Write a situation and a sequence of prompts. Answer one turn at a time. |
| Grammar, practice, and extra practice | Write a prompt and add an optional model answer or explanation. |

Drafts save as you type. Choose **Save only** to keep an attempt in your history or **Queue for feedback** to add it to your local review queue. After submission, open **Model answer** to compare your work with any examples you added.

## Review your progress

The progress bar counts each exercise once, even if you try it several times. You decide when to mark the lesson complete.

Tap a flashcard to reveal the answer and rating controls. Swipe left or right to move between cards, use the on-screen arrows, or press the left and right arrow keys while the card has focus.

The pause button on the Overview banner turns off animations across the app. This preference stays in your browser. The app also respects your device’s reduced motion setting.

- Open a lesson or **History** to revisit earlier answers and feedback. Search by keyword, or filter the history by lesson, exercise type, status, and date.
- Use **Flashcards** to study vocabulary and revisit exercises you have tried. **Review soon** schedules another review in 10 minutes. **Learning** increases the interval in stages. **Mastered** schedules a review in 30 days.
- Mark a lesson complete when you are ready. The calendar highlights days when you saved an attempt.

## Work with a reviewer

You can add feedback directly to any attempt. To exchange a batch with a teacher or study partner, use the **Feedback** tab. The queue stays in your browser until you choose to export and share a file. The app does not send messages or grade answers automatically.

1. To queue earlier work, filter by **Saved**, narrow the results, and select **Queue all shown**.
2. Filter by **Pending** and select **Export pending**. Share the JSON file only with someone you trust. It contains the selected prompts and your answers.
3. Ask the reviewer to fill in `comment` for each returned entry. They can also fill in `correction`, `natural`, `reason`, and `tag`. Keep unused fields as empty strings and leave the IDs and original answers unchanged.
4. Select **Import feedback** and open the returned file. To return a partial batch, remove unfinished rows first. A mismatched, withdrawn, or previously reviewed entry prevents the entire batch from being applied.

## Storage and privacy

The standalone journal lives in your browser's local storage. Clearing site data or switching devices can make your journal unavailable. Storage is limited and unencrypted. Use a trusted host, especially if other apps share the same origin.

The integrated edition stores your journal, including drafts and optional learning preferences, in the private Site database. Review the [data and access boundaries](integration/SETUP.md#data-and-access-boundaries) before connecting.

Open **Data & privacy** to choose what to keep or share.

| Download | Contents | Intended use |
| --- | --- | --- |
| Lesson pack | Lesson materials and model answers | Share exercises. Importing a pack appends lessons. |
| Full backup | Lessons, drafts, attempts, feedback, review schedule, and theme | Move your journal or restore it after data loss. Restoring replaces your current journal after confirmation. |
| Activity summary | Aggregate counts only | Share progress without disclosing answers. |

Keep backups and feedback files outside the repository. The language preference is stored separately. All interface assets are bundled with the app. The optional **Listen** feature uses browser speech synthesis, which may rely on an online voice service.

## Hosting and development

Serve the `docs` directory on your computer or a private host for personal use. Public deployment requires prior written permission under the [license](LICENSE). The integration requires the Worker build. The test workflow does not deploy either edition.

Run the tests with Node.js 22.13 or later. No additional packages are required.

```sh
node --test
```

| File | Responsibility |
| --- | --- |
| [core.js](docs/core.js) | Data validation, attempts, review intervals, and feedback exchange |
| [app.js](docs/app.js) | Interface, events, local storage, and downloads |
| [languages.js](docs/languages.js) | Language options and translations |
| [styles.css](docs/styles.css) | Responsive layouts and light and dark themes |
| [platform.test.js](tests/platform.test.js) | In-memory tests for study workflows, data integrity, and localization |
| [site.test.mjs](tests/site.test.mjs) | Worker, SQLite, identity isolation, feedback, and revision conflict tests |
| [worker.js](integration/worker.js) | Authenticated journal API and MCP endpoint |
| [tools.js](integration/tools.js) | Tool schemas and teacher permissions |
| [sync.js](integration/sync.js) | Private Site synchronization and learning preferences |

## License and credits

Copyright © 2026 [Misaka10444](https://github.com/Misaka10444). All rights reserved except as granted in the [Personal Noncommercial License](LICENSE).

You may study, modify, and privately host a copy for your own noncommercial learning or research. Keep the credits intact. Your own lessons and answers remain yours. You can share them with a teacher or study partner.

Commercial use, resale, public hosting, redistribution, or using the artwork in another project requires prior written permission, subject to the exceptions in the license. GitHub viewing and forking rights remain unchanged.

See the [artwork credits](NOTICE) and [contribution guidelines](CONTRIBUTING.md). To request permission, contact the maintainer through the [original repository](https://github.com/Misaka10444/English-Practice-Hub).
