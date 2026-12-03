<div align="center">

<img src="docs/screenshots/hero.png" alt="The AI Training landing page on a laptop and on a phone" width="100%">

<br>

# AI Training

### Practical AI courses, with every material in one place.

A closed learning platform: a public course catalogue, a calm space for learners, and a
back-office where trainers build courses and invite people. In Portuguese and English.

<br>

[![CI](https://img.shields.io/github/actions/workflow/status/neteinstein/AI-Training/ci.yml?branch=main&label=CI&logo=githubactions&logoColor=white&style=for-the-badge)](https://github.com/neteinstein/AI-Training/actions/workflows/ci.yml)
![Languages](https://img.shields.io/badge/PT_%7C_EN-bilingual-1d4ed8?style=for-the-badge&logo=googletranslate&logoColor=white)
![Access](https://img.shields.io/badge/access-invite_only-0d9488?style=for-the-badge&logo=gitbook&logoColor=white)
![Accessibility](https://img.shields.io/badge/WCAG_2.1-AA_checked-f59e0b?style=for-the-badge&logo=w3c&logoColor=white)

![Next.js](https://img.shields.io/badge/Next.js_16-000000?style=flat-square&logo=nextdotjs&logoColor=white)
![React](https://img.shields.io/badge/React_19-149eca?style=flat-square&logo=react&logoColor=white)
![TypeScript](https://img.shields.io/badge/TypeScript-3178c6?style=flat-square&logo=typescript&logoColor=white)
![Supabase](https://img.shields.io/badge/Supabase-3ecf8e?style=flat-square&logo=supabase&logoColor=white)
![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS_4-06b6d4?style=flat-square&logo=tailwindcss&logoColor=white)
![Playwright](https://img.shields.io/badge/Playwright-2ead33?style=flat-square&logo=playwright&logoColor=white)
![Vitest](https://img.shields.io/badge/Vitest-6e9f18?style=flat-square&logo=vitest&logoColor=white)

[**Take a look**](#take-a-look) &nbsp;·&nbsp; [**Features**](#what-it-does) &nbsp;·&nbsp;
[**Try it**](#try-it) &nbsp;·&nbsp; [**Technical guide**](TECH.md)

</div>

<br>

## 🎓 What it is

AI Training is where a course continues after the training sessions. People find a course, ask
for information and attend the sessions with a trainer. When the course starts, each person gets
a personal invitation and finds up to a month of slides, videos, readings and notes to
consolidate what they learned, on a laptop or on a phone.

Trainers run all of it themselves: no spreadsheets, no shared drives, no sending links around.

## 👥 Who it is for

|                                                   🌍 Visitors                                                   |                                                 🧑‍🎓 Learners                                                 |                                       🧑‍🏫 Trainers                                       |
| :-------------------------------------------------------------------------------------------------------------: | :---------------------------------------------------------------------------------------------------------: | :-------------------------------------------------------------------------------------: |
| Browse courses by **area** and **level**, read what each one covers, and ask for information from a short form. | Sign in once and see **only your courses**, with every material a click away, in the order the trainer set. | Create courses, add content, **invite people** and see who is enrolled, from one place. |

<a id="take-a-look"></a>

## 🖼️ Take a look

> The screenshots show the Portuguese interface, the default language. Every screen is also
> available in English.

### A public site that explains itself

<table>
<tr>
<td width="50%" valign="top"><img src="docs/screenshots/catalogue.png" alt="The course catalogue, filtered by area and level"></td>
<td width="50%" valign="top">

**Find the right course**

Courses are grouped by **area** (a profession, such as teachers or doctors) and **level**
(beginner or advanced). Visitors filter by both, read a short summary, and see the length at a
glance.

Not on the list? A request form on the landing page lets anyone say which profession or course
they want. Trainers turn those requests into invitations.

</td>
</tr>
</table>

### A quiet place to learn

<table>
<tr>
<td width="50%" valign="top"><img src="docs/screenshots/learner-course.png" alt="A course page with its modules and materials"></td>
<td width="50%" valign="top"><img src="docs/screenshots/learner-material.png" alt="A text material with a copyable prompt"></td>
</tr>
<tr>
<td valign="top">

**Modules, in order.** Each course is split into modules; each module holds slides, videos,
readings and pages. Everything for the course is on one screen.

</td>
<td valign="top">

**Pages worth reading.** Trainers write in Markdown. Prompts get a one-click **Copy** button, and
**Previous / Next** keep learners moving through the course.

</td>
</tr>
</table>

### Questions, answered when there is time

<img src="docs/screenshots/messages.png" alt="A learner's conversation with the trainer of a course, and the same conversation in the back-office" width="100%">

Each course names its trainers, and its learners can write to them from the course. It reads
like a chat, but nobody has to be online: the question waits for a trainer, and the answer
waits for the learner, each marked where the other will see it.

### A back-office trainers can use without a manual

<table>
<tr>
<td width="50%" valign="top"><img src="docs/screenshots/office-dashboard.png" alt="The trainer dashboard with course, learner and request counts"></td>
<td width="50%" valign="top"><img src="docs/screenshots/office-content.png" alt="Editing a course's modules and materials, with visibility switches"></td>
</tr>
<tr>
<td valign="top">

**A dashboard that answers "what needs me?"** Published, draft and unlisted courses, active
learners, pending invitations and new requests; below them, the learners' messages still to
answer and the latest requests and invitations, and shortcuts to invite someone or start a course.

</td>
<td valign="top">

**Content you can rearrange.** Add materials, reorder them, and use the **Visible / Hidden** switch
to prepare a lesson without learners seeing it. A badge flags material that is missing in one
language.

</td>
</tr>
<tr>
<td width="50%" valign="top"><img src="docs/screenshots/office-users.png" alt="The list of users with their roles and number of courses"></td>
<td width="50%" valign="top"><img src="docs/screenshots/office-confirm.png" alt="The question asked before deleting a material"></td>
</tr>
<tr>
<td valign="top">

**Everyone in one list.** Search people, see their role and courses, send a new access link, or
remove an account.

</td>
<td valign="top">

**Hard to break things.** Anything destructive asks first, and says what will happen.

</td>
</tr>
</table>

### On every screen size

<img src="docs/screenshots/mobile.png" alt="The landing page, catalogue, a course and the back-office on a phone" width="100%">

Learners follow their courses on a phone, and trainers can run the back-office from one.
Nothing scrolls sideways, even on a 320 px screen.

### In two languages

<img src="docs/screenshots/bilingual.png" alt="The landing page in Portuguese and in English" width="100%">

Switch language at any time with the **PT / EN** toggle. Course names are written in both
languages. Emails, including invitations and password resets, arrive in each person's own
language.

<a id="what-it-does"></a>

## 🧩 What it does

### Every kind of material

| &nbsp; | Kind                | What learners get                                                    |
| :----: | ------------------- | -------------------------------------------------------------------- |
|   📄   | **Uploaded file**   | PDFs open in a built-in viewer; other files download                 |
|   🎬   | **Video**           | YouTube (cookie-free) or Vimeo, loaded when they press play          |
|   🗂️   | **Google document** | Slides, Docs, Sheets or a Drive file, embedded from the sharing link |
|   🔗   | **Link**            | Opens the other site in a new tab                                    |
|   📝   | **Text page**       | Written in Markdown, with copyable prompts and call-out boxes        |
|   ✅   | **Quiz**            | Questions to practise with; the result and the reasons come at once  |

### Light or dark

The site follows the device: dark when the phone or computer is set to dark, light otherwise.
A switch beside the language toggle lets each person choose light, dark or automatic, and the
choice is remembered on that device.

### Invitations, not sign-ups

There is no public sign-up. A trainer invites someone by email, or copies a link to pass on by
hand, and that person chooses a password. Someone who already has an account just gets the new
courses.

### Courses with a life cycle

A course is a **draft** (trainers only), **published** (public site and enrolled learners) or
**unlisted** (hidden from the public site; enrolled learners keep access). A course with learners
cannot be deleted, only unlisted.

### Editions of a course

A course can run more than once. Each **edition** has its own learners and, if you like, dates.
Every edition shows the course's materials; a trainer can hide some of them in one edition and
add materials that only that edition gets. Editions marked as public are listed on the course's
page as upcoming dates.

### Progress at a glance

Learners see how far along they are in each course, and a tick on what they have already
opened. Trainers see the same for every learner of a course, with the day each was last active,
and can open one person's page to see what they opened and when. A material counts once its
page, its download or its link has been opened, and a quiz once it has been handed in; a
trainer looking around is never counted.

### Trainers of a course, and a way to ask them

Each course says who teaches it: whoever creates a course does, until its trainers are chosen
on its page. Learners see those names on the course, with a place to **write to them**. It
looks like a chat and works like a letter box: the learner asks, a trainer answers when they
next come by, and nobody has to be there at the same time. A learner finds a new answer marked
on their course; a trainer finds what is waiting in **Messages**, with a count in the menu.
Trainers share each conversation, so any of them can answer, and the learner sees who did.

### Consultants who review the content

A **consultant** is someone asked to check a course before or while it runs: a subject expert,
a coordinator, a client. A global trainer gives them courses, as they give an assigned trainer
theirs. The consultant signs in where learners do and sees every material of those courses,
drafts, hidden ones and those for trainers included; they can try the quizzes and see the
answers, and they change nothing and see nothing about learners. Below the course and each
material they **write feedback**, which the course's trainers find on its **Feedback** tab
(counted there and in the list of courses) and mark as dealt with. The consultant sees which of
theirs were.

### Quizzes for practice

A trainer writes questions in Portuguese, English or both: two or more answers each, one or
several of them right, and an explanation if they like. A learner answers them all, hands the
quiz in and sees at once what was right and why, then tries again as often as they want. Every
attempt is kept: the quiz's page in the back-office lists each learner's best result, number
of attempts and last attempt. What is right is not sent to the browser before a quiz is handed
in.

### A backup in one click

From the back-office, a trainer downloads the whole platform as a ZIP file: the catalogue with
its editions, every module and material, the quizzes' questions, the uploaded files and, when
they choose, the people, their enrolments, progress and quiz results, the messages they
exchanged with trainers, and the requests. A README inside says what is where.

## 🔐 Built to be trusted

- **The database decides who sees what.** Rules live in Postgres, so a forgotten check in a page
  cannot expose anything.
- **Private files.** Uploads are only available to enrolled learners, through links that expire
  after a minute.
- **Invitation links survive email scanners.** A one-time link only counts when the person
  presses _Continue_.
- **Safe by default.** Strict security headers, sanitised Markdown, and embeds only from
  approved video and Google hosts.
- **Accessible.** Every main screen passes automated WCAG 2.1 A and AA checks, and the
  back-office works with the keyboard alone.
- **Tested for real.** Unit tests, database rules checked as visitor, learner and trainer, and
  browser journeys at desktop and phone sizes, on every change.

<a id="try-it"></a>

## 🚀 Try it in five minutes

You need [Node.js 22](https://nodejs.org) and [Docker](https://www.docker.com).

```bash
npm install
npm run db:start      # local Supabase: database, auth, storage, mail catcher
npm run env:local     # writes the local URL and keys to .env.local
npm run seed:dev      # demo accounts, enrolments and a sample PDF
npm run dev
```

Open <http://localhost:3000> and sign in as the demo trainer or a demo learner. The accounts and
everything else are in the [technical guide](TECH.md#getting-started).

## 📚 Documentation

| Read                                                           | For                                                                                     |
| -------------------------------------------------------------- | --------------------------------------------------------------------------------------- |
| [**TECH.md**](TECH.md)                                         | Stack, scripts, code layout, access rules, tests, and the step-by-step guide to go live |
| [Getting started](TECH.md#getting-started)                     | Running the whole thing on your computer                                                |
| [Going live](TECH.md#going-live)                               | Supabase, email, hosting and the first trainer                                          |
| [Database and access rules](TECH.md#database-and-access-rules) | Who can read and change what                                                            |

> [!NOTE]
> The interface text, the privacy notice and the demo catalogue are placeholders, to be replaced
> before the first class. [Going live](TECH.md#before-the-first-class) lists what to change.

<div align="center">

<sub>Built with Next.js and Supabase.</sub>

</div>
