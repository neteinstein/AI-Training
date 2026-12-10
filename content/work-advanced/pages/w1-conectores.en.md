Connectors, projects and memory in the five tools, step by step. Follow the section for the tool you use. You always sign in on Google's or Microsoft's own page, so the AI app never sees your password, and you can take the permission back at any time.

## Connect, set permissions, build, prune

### ChatGPT

1. **Connect:** sidebar **Plugins** (chatgpt.com/plugins) > Google Calendar, Google Drive, Outlook Email or Outlook Calendar > **Install plugin** > **Connect**, and sign in.
2. **Permissions, on the web:** profile menu > **Settings > Plugins > Permissions** sets your default. For one app: **Settings > Plugins** > the app > **Permission**, turn off "Use for all accounts", pick the account, choose **Always ask** or **Allow read-only tools**, then **Save**. Avoid **Allow all tools**.
3. **Per chat:** type **@** and the plugin's name, or pick it from **+**.
4. **Project:** hover over **Projects** > **+** > a name > **Create project**. Instructions: **•••** > **Project settings** > **Instructions**. Files: 5 on Free, 25 on Go and Plus, 40 on Pro, Business and Enterprise.
5. **Memory:** **Settings > Personalization > Memory** to see and delete saved memories; **Delete and turn off memory** is in the **•••** menu. ChatGPT may also remember what it read through a plugin.
6. **Without memory:** a new chat > **Temporary** > **Unpersonalized**.
7. **Training:** on Free, Plus and Pro it is on by default. Turn it off in **Settings > Data controls > Improve the model for everyone**.

On Business and Enterprise, your admin decides which plugins and actions you have, and only admins add custom connectors by URL.

### Claude

1. **Connect:** sidebar **Customize > Connectors**, or **Plugins** if that is what your sidebar shows (claude.ai/customize/connectors). Open **Discover** if you see it, find Google Calendar, Google Drive or Microsoft 365, then **Connect to Claude** or **Add**, and sign in.
2. **Permissions:** your connectors > the connector > **Permissions** tab > **Tool permissions**. Reading tools: **Always allow**. Tools that create or edit: **Always ask** (some accounts say **Needs approval**). Tools that send, reply, forward or delete: **Blocked**.
3. **Per chat:** **+** in the message box > **Connectors** > switch off what this chat doesn't need.
4. **Project:** **Projects** > **+ New Project** > a name > **Set project instructions** > **Save instructions**, then add files with **+** in the knowledge panel. Free plans have up to 5 projects.
5. **Memory:** **Settings > Your Claude** > **Manage** next to **Your memory** > **Topics**. Open a topic to edit it or **Delete** it. **Reset memory** deletes all of it, permanently.
6. **Without memory:** a new chat outside a project > the ghost icon (incognito).
7. **Training:** on personal plans, chats help improve models only if you allow it under **Model Improvement**, and the raw content of connectors is never used.

At work, an Owner adds each connector for the organisation first, and a Microsoft work account needs your Microsoft admin's consent. With a personal Microsoft account, write tools are on by default: set them in **Tool permissions**.

### Gemini

1. **Connect:** sidebar **Customize** (if it is missing, **More** first) > **Connectors** > **Add** next to Google Workspace (Gmail, Calendar, Drive, Docs, Keep, Tasks). On the phone: **Menu > Customize > Connectors**. Gemini History must be on, and so must Gmail's **Smart features in other Google products**.
2. **Permissions:** in a chat, Gemini can create and edit calendar events when asked, so ask for reading only. If your account shows **App actions** under the connector, set anything that writes to **Always ask**.
3. **Per chat:** type **@** and pick the app.
4. **Notebook:** sidebar **Notebooks** > **New notebook**. In Portugal, as in the rest of the EEA, connect Gemini Notebook first: type **@Gemini Notebook** or add it under **Connectors**. Or use notebook.google.com.
5. **Memory:** **Settings > Personal context > Memory** (some screens say **Personal Intelligence**). To remove what Gemini knows, delete the chats in **History** and disconnect the app: one without the other is not enough.
6. **Without memory:** **Temporary chat**, next to **New chat**. It can't use connected apps.
7. **Training:** on personal accounts, chats are used for training by default and a sample is read by human reviewers, connected-app content included. Turn it off in **Settings > Gemini History**, and don't connect apps that hold anything you wouldn't want a reviewer to see.

As of 9 December 2026, custom connectors by URL are not available in Portugal (US only): use Google's own apps. Personal Gems are removed on 17 December 2026 and become skills, under **Customize > Skills**.

### Grok

1. **Connect:** grok.com/connectors > **New Connector** > Gmail, Google Calendar, Google Drive or Outlook > sign in (Google: **Allow**; Outlook: **Accept**). In a chat: **+** > **Connectors** > **+ Add connector**. On the phone: **Settings > Connectors**. Outlook and Teams need a Microsoft work or school account.
2. **Permissions:** Gmail and Google Calendar connect read-only; on Business and Enterprise, the admin turns on drafting and sending. As of December 2026 Grok documents no per-tool setting (always allow, ask first, block) for chat connectors, so ask for drafts and keep the Never line.
3. **Per chat:** type **@** and the connector's name, or pick it from **+** > **Connectors**.
4. **Project:** a new project in the sidebar. The instructions go in the project's config tab; files can come from your computer or from Google Drive.
5. **Memory:** the memory summary in **Settings**. Edit what Grok remembers, or select text in it to correct or remove it.
6. **Without memory:** the closest is **Private Chat**, the ghost icon at the top right: it isn't kept in your history and is deleted within 30 days. Whether it uses memory is not documented as of December 2026.
7. **Training:** on personal plans, chats may be used for training: untick **Improve the model** in **Settings > Data Controls**. Private Chat isn't used for training, and each connector page says that service's data isn't used either.

On Business and Enterprise, an admin first adds each connector in console.x.ai; OneDrive and SharePoint exist only there. Custom connectors by URL: **New Connector > Custom**, for a server on the public internet.

### Microsoft Copilot

**Personal account** (Microsoft 365 Personal, Family, Premium or Pro):

1. **Connect:** **Profile** > **Connectors** > **Connect** next to Outlook.com, OneDrive, Gmail or Google Drive > **Continue to** the service. Sign in with the same Microsoft account you use for Copilot.
2. **Per chat:** on copilot.com, **+** > **Use connectors**, then the toggles.
3. **Memory:** **Profile** > **Memory**; **Delete all Memory** removes it all. Microsoft documents this path only for the older app; in the updated app, check in your tool.

These connectors search and read; Microsoft does not document writing through them, and says it does not use their data to train Copilot. As of 9 December 2026 there is no published EU availability: if **Connectors** is missing, upload the files to the chat instead.

**Work account** (Microsoft 365 Copilot licence):

1. **Connect:** Outlook, OneDrive and Teams come with the licence. For other sources: Copilot Chat > **...** > **Settings** > **Sources** > the source > **Connect**, if your admin has turned it on.
2. **Permissions:** reading runs without asking; creating, updating and deleting ask first. Choose **Allow once**, not **Always allow**. To reset: **Settings > Sources** > the connector > **Write/Delete tools**.
3. **Memory:** **... Settings and more** > **Chat settings** > **Personalization** > **Manage saved memories** > **Delete** or **Delete all memories**. Deleting a chat does not delete the memories made from it.

**Knowledge base, both accounts:** m365.cloud.microsoft > **Notebooks** (now called Copilot Workspaces) > **All notebooks** > **New notebook** > a name > **Add content to References** > **Create**.

## When you finish

Write down, for each connector: what it may read, what it may change, and what is blocked. You will need that list for the 30-day review in week 4.

> **Disconnecting is not deleting.** In ChatGPT and Gemini, disconnecting a service stops future access but leaves past chats and memories. Delete those too if you want them gone.

Checked on 9 December 2026. Menus and plans change: check before each session.

© 2026 Pedro Vicente · training.pedrovicente.pt
