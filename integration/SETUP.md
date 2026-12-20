# Set up a private ChatGPT edition

This branch contains a **development template**. The Worker, storage adapter, and plugin tools have been tested locally with an in-memory SQLite database and simulated Site identities. A live ChatGPT Sites deployment and plugin installation still need verification. The public repository provides source code only.

## Requirements

- Access to ChatGPT Sites and permission to create and connect a Site-hosted plugin.
- A **new private** ChatGPT Site for each installation. Use an account and workspace you trust. Do not use a shared public endpoint for this Worker.
- Node.js 22.13 or newer for development and checks. No separate OpenAI API key is needed. Account limits and hosting terms still apply.

## Set up with ChatGPT

Download this branch as a ZIP, attach it to a new chat with Sites available, and use the following prompt. Review the proposed Site and permissions before connecting. Site creation and plugin access depend on account eligibility.

> Create a new private ChatGPT Site from the attached English Practice Hub source. Use the Worker build in integration/SETUP.md and keep the audience restricted to me. Never edit or reuse an existing Site, project ID, database, or plugin. Do not copy conversations, personal details, existing journal entries, or sample lessons. Start with an empty journal. Register a fresh Site, use its own project ID, enable the MCP capability, bind D1 as DB, include the ordered SQL migrations, run the tests, build the Worker, and deploy it privately. Stop if private access or trusted Site identity is unavailable. Verify the new Site and show me how to connect its plugin. Check study_overview without creating any data. Report the actual deployment and verification results.

## Build contract

1. Register an empty, owner-only Site with a server runtime. Copy this branch into the fresh Site checkout without Git history, generated files, local settings, or exports.
2. Keep the new Site's own `.openai/hosting.json`. Merge the fields in [hosting.example.json](hosting.example.json) into that file. Preserve the assigned `project_id`. Use a Worker deployment with no static entry. Never commit the generated Site identity or its credentials to a public repository.
3. Run `node --test` from the checkout root. Tests build an isolated bundle in `.test-build/`. This is a test artifact only.
4. Run `node integration/build.mjs` from the same root. The build emits `dist/server/index.js`, `dist/.openai/hosting.json`, and `dist/drizzle/0000_journals.sql`. The Worker contains all interface assets. The source also keeps the ordered migrations in `drizzle/`. Use the Sites publishing workflow to apply the schema and deploy the Worker. Never run a migration from a request handler.
5. Keep the Site private. Install and connect the Site's plugin in ChatGPT when prompted. Verify the six tools are available. Each person needs a separate installation. Sending someone the Site URL does not install a plugin.
6. Open **Data & privacy** to set an optional level, goal, feedback language, and teaching preferences. These fields start empty. To customize your teaching workflow, see the [teaching guide](TEACHING.md).

## Check the installation

- Ask ChatGPT to use the new plugin's `study_overview`. Expect zero lessons and zero pending answers on a new installation. Check that the Site shows the same empty journal.
- When you are ready for your first lesson, ask ChatGPT to create one. Return to the Site and use **Refresh**. An added lesson should appear only in your journal.
- Select **Save only** to exclude an attempt from the teacher queue. Select **Queue for feedback** on an answer you want to share, then wait for **Synced with your Site**. Ask ChatGPT to review the pending work. Refresh and check the feedback against your original answer.
- If a save fails or a second session changes the journal, export a backup of your unsynced work before reloading. Check the current journal before restoring. A restore replaces it.

## Data and access boundaries

The Site serves the journal and the same account's plugin tools. It depends on the Sites gateway authenticating requests and supplying a trusted, Site-scoped identity. Never expose this Worker directly on a host where a caller can supply its own identity headers. Keep the database and deployment private.

The browser can read and edit the signed-in learner's journal. The server uses the authenticated identity to scope database operations. Updates include a revision number so competing writes cannot silently replace each other. One serialized journal per identity is limited to 1,000,000 UTF-8 bytes in this version. Larger journals need a different storage layout. Back up regularly.

The plugin can read study preferences, lesson prompts and materials, aggregate progress, recent focus tags, and pending answers. It cannot retrieve unsubmitted drafts or saved-only answer text. It can add lessons, append exercises, and attach feedback to pending attempts. It has no tool for arbitrary database access, removing history, restoring a backup, or changing permissions. Treat all text entered into shareable fields as visible to the teacher. A reviewer should use short category labels for focus tags and avoid personal details.

The platform stores drafts and history in the private Site database. It does not copy local journals into a Site on startup. Interface language is a device preference. Speech playback may use an online browser service. ChatGPT handles teaching in the conversation when you invoke the plugin. There is no background grading, microphone recording, or automatic message delivery.

## Reference

- [Hosting a plugin with ChatGPT Sites](https://help.openai.com/en/articles/20001547-hosting-a-plugin-with-chatgpt-sites)
- [Creating and using ChatGPT Sites](https://help.openai.com/en/articles/20001339-creating-and-using-chatgpt-sites)
