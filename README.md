# Mass Intentions

A small web app for the parish office. It reads the Mass intentions from a Google Calendar for any dates you pick. You can then check and tidy them, and download a print-ready PDF.

- **No server and no database.** It is a plain web page (hosted free on GitHub Pages). Staff sign in with Google, and the app reads the calendar directly from the browser.
- **Read-only.** It never changes Google Calendar. Edits made in the app stay in that browser until the next reload.
- **No installs.** Staff just open the link.

## How staff use it

A step-by-step tutorial opens automatically the first time someone uses the app on a computer. It can be reopened any time with **? How to use** at the top of the page. The ⓘ buttons next to fields and options show short tips. The tutorial wording is in [js/tutorial.js](js/tutorial.js).

1. **Sign in with Google.** Use an account that can see the Mass intentions calendar.
2. **Pick the calendar and dates.** "Next week" is selected by default. Then click **Load intentions**.
3. **Check and organise.**
   - Correct spelling and choose categories.
   - Drag ⠿ to move an intention to another Mass.
   - Add or remove intentions and Masses.
   - Type a feast day or note under a date.

   **Undo** reverses mistakes. Work is saved automatically on that computer.
4. **Print.** Set the parish name, paper size and options once (they're remembered). Then click **Preview** or **Download PDF**.

### How the calendar should be filled in

| Event title | Becomes |
|---|---|
| `Michael Cascio (Deceased)` | **Michael Cascio**, category *Deceased* |
| `Densil and Neng Iligan (Surgery)` | **Densil and Neng Iligan**, category *Surgery* |
| `Pro Populo` | **Pro Populo**, no category |
| `Available` | A Mass with no intention booked |
| `A Smith (Deceased); B Jones (Ill Health)` | Two intentions at the same Mass |

- The event's **start time is the Mass time**. Events at the same time on the same day are combined into one Mass.
- **All-day events** (e.g. "Third Sunday of Advent") appear as a note under that date.
- The **event description** is the person who **offered the Mass** (a leading "Offered by:" or "Requested by:" is removed). It is printed as "Offered by …" unless that option is switched off.
- Each intention gets a **colour dot**, set from its category:

  | Dot | Group | Categories |
  |---|---|---|
  | 🟡 Yellow | Celebration / Anniversary | Thanksgiving, Birthday, Wedding Anniversary, Anniversary |
  | 🟢 Green | General intention | Special Intention, Pro Populo, no category, anything else |
  | 🟣 Violet | Death / Illness | Deceased, Recently Deceased, Deceased Anniversary, Ill Health, Surgery |

  Staff can click a dot to change it. Colours and groups are set in [js/config.js](js/config.js).
- Category spellings are tidied automatically. For example, `Deceased Anniv` becomes *Deceased Anniversary* and `RIP` becomes *Deceased*. The list lives in [js/config.js](js/config.js).

## Setup (one time, about 15 minutes)

### 1. Put the app on GitHub Pages

1. Create a new repository on GitHub, e.g. `mass-intentions`, and upload these files.
2. In the repository, go to **Settings → Pages**. Under **Build and deployment**, choose **Deploy from a branch**, then **main** and **/ (root)**. Save.
3. After a minute the app is live at `https://<your-github-username>.github.io/mass-intentions/`.

> GitHub Pages on a free account needs a **public** repository. That's fine here, because the code contains no parish data. Intentions are only ever read live from Google by a signed-in user.

### 2. Allow Google sign-in (Google Cloud)

1. Go to <https://console.cloud.google.com/>, signed in with the parish Google account. Create a project, e.g. **Mass Intentions**.
2. Open **APIs & Services → Library**. Search for **Google Calendar API** and click **Enable**.
3. Open **Google Auth Platform** (also listed as *OAuth consent screen*):
   - **Branding:** set the app name ("Mass Intentions") and a support email.
   - **Audience:** set the user type to **External** and leave the status as **Testing**. Under **Test users**, add the Gmail address of every person who will use the app (up to 100).
   - **Data access:** add the scope `https://www.googleapis.com/auth/calendar.readonly`.
4. In **Clients**, click **Create client**:
   - Application type: **Web application**
   - Authorised JavaScript origins:
     - `https://<your-github-username>.github.io`
     - `http://localhost:8000` (only needed for testing on your own computer)
   - Click **Create**, then copy the **Client ID**.
5. Paste the Client ID into [js/config.js](js/config.js) as `googleClientId: '…apps.googleusercontent.com'`. Then commit the change. The Client ID is not a password; it only works from the addresses listed above.

The first time each person signs in, Google warns that it **"hasn't verified this app"**. That is expected for a private parish tool in Testing mode. Click **Continue**. To remove the warning, Google would need to review the app, which isn't needed for staff use.

### 3. Give staff access to the calendar

Each staff member's Google account must be able to see the calendar. In Google Calendar, open the calendar's **Settings and sharing → Share with specific people**, add their Gmail, and choose **See all event details**. Alternatively, staff can sign in with the parish account itself.

Optional: put the calendar's ID (Settings → *Integrate calendar* → Calendar ID) in `defaultCalendarId` in [js/config.js](js/config.js), so the calendar is selected automatically.

## Customising

- **Settings, categories, default parish name and paper size:** [js/config.js](js/config.js)
- **Printed layout** (columns, fonts, header, footer): [js/pdf.js](js/pdf.js)
- **How event titles are read:** [js/parser.js](js/parser.js)

## Testing on your own computer

The app must be served over `http://` (not opened as a file):

```
python -m http.server 8000
```

Then open <http://localhost:8000>. **Try it with sample data** works without any Google setup.

## Files

```
index.html          the page
css/styles.css      the look of the page
js/config.js        settings: the file to edit
js/app.js           screen logic: editing, drag and drop, undo, saving
js/calendar.js      Google sign-in and Calendar API (read-only)
js/parser.js        event titles → intentions
js/pdf.js           printed layout (uses pdfmake)
js/dates.js         date/time formatting
js/sample-data.js   made-up example events
js/tutorial.js      first-time tutorial pop-up (wording lives here)
```
