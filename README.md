# ASHA Register

An offline, English and Telugu household visit register. A worker records each visit once and exports a monthly Excel file. The Android and browser editions each store their own records. Neither automatically uploads patient information.

**Development prototype.** Try the fictional practice register first. Physical Android device testing, security review and departmental approval are still pending. Keep real patient records, backups, credentials and signing material out of this repository.

## Downloads

- [Android 2.0 APK with local SQLite storage](downloads/ASHA-Register-2.0.apk) · Android 8 or later with a current Android System WebView
- [Standalone browser edition](AshaRegister/ASHA%20Register.html) · use **Download raw file** and open the downloaded HTML in Chrome or Edge
- [Blank Excel template](downloads/ASHA%20Register%20Template.xlsx)

- [Blank bilingual pregnancy register](downloads/Pregnancy%20Register.xlsx) with 21 columns. Asterisks indicate required entries.

## Version 2.0 fieldwork pilot

Use fictional records. This is an independent prototype. Access to care must never depend on app use.

- **ASHA worker** → **Household tasks**. Add a coded visit or set follow-up dates on visits, pregnancy or vaccination entries. Use the same village and household code within a home. Where no code exists, the address is a grouping aid. Check identity before acting. People are never merged merely because names match. Use the arrows to reorder stops offline. Each task keeps its own source and date. An unrelated later visit cannot close it. Check historical open dates after upgrading. Use **Completed** to reopen tasks and **Daily summary** to correct the latest action, flag a question and preview the report.
- **ANM** and **Supervisor** accounts can review cases created locally or imported explicitly. These are self-selected local roles. They cannot browse worker or family accounts and do not establish official authority. In **Review cases**, enter a PHC-approved reference, contact outcome and responsible role. Keep reported and documented dates separate. Select **Preview handoff**, verify the recipient code and use a unique file password. Send the encrypted case through an approved channel and provide the password separately. Check the sender before accepting a file. Return reviews using the same process. Duplicate and divergent histories require manual reconciliation. Staff must check the official record separately. The app cannot certify an official correction.
- **Incentives** keeps the evidence reference and amounts claimed, approved and paid. Estimated amounts require a state circular, effective date, eligibility rule, rate, quantity and manual confirmation with a facilitator. No official rates are supplied.
- **Patient / Family** has context-specific entry labels, searchable vaccine suggestions, appointment details, optional generic alerts for selected confirmed appointments and local discrepancy flags. Preview the recipient and fields before saving a private copy. Copies, printed reminders and Excel exports are unencrypted and can persist. No file is sent automatically. Use **Paper reminder without login** to create a printable image without storing a diary entry.
- **Telugu dictation** requires on-device recognition and an installed Telugu speech model. On Android it requests microphone permission only after tapping the dictation button. Unsupported devices can use typing. Review the recognized text before insertion. Never dictate real patient details during testing.
- **Storage**. Back up before upgrading. The browser migrates an existing encrypted account after successful login, verifies the rollback copy in IndexedDB and leaves the original encrypted localStorage record intact. Continue in the same browser, address and profile. The old app cannot see new changes. In-app rollback downloads contain the pre-upgrade state only. Clear site storage only after confirming an external backup. Android compares revisions, reuses unchanged encrypted rows and updates SQLite transactionally. Restore 2.0 backups using 2.0 or later.
- **Guide & pilot** provides links to RCH, U-WIN and ABDM, a bilingual practice plan, synthetic trial measurements and a stop indicator. There is no government API connection, scraping, automatic upload or cloud sync. [Pilot checklist](docs/pilot.md).

## Account types

Choose **Create new user** and select **Patient / Family** for a private health diary or **ASHA worker** for fieldwork. The account type is saved in the encrypted profile. Existing accounts remain worker accounts. Both types use the same login page. Each new local account starts empty, even when the name or worker code matches another account. Registration does not verify employment or grant access to any other register.

The family dashboard shows the next appointment and recent entries. Use **Add entry** to record a visit, medicine, vaccination or note. Type a family member’s name or select a previous name. Use distinct names for different people. The diary can be searched and filtered by person and type. **Appointments** has pending and completed lists. Dates appear in the app only. Only opted-in, confirmed appointments use device alerts.

All users of a shared family login can read and change all of its entries. Create separate accounts for privacy. The diary does not import ASHA records or send entries to workers. Choose **Account** to download an encrypted backup and **Restore backup** on the login screen to restore a copy in version 2.0 or later.

## Child vaccinations in version 1.7

1. In **Patient / Family**, open **Vaccines → Add child** and enter the name and birth date. Include JE only for applicable districts. Include HPV only for eligible girls aged 14. Older diary notes remain separate to avoid matching children or doses by guesswork.
2. Pick the child and a dose. Enter the actual date from a record, or a clinic appointment for a pending dose. A review flag means the record needs checking. It cannot determine whether a vaccination was missed or whether a dose is appropriate. Ask your ANM or clinic to confirm eligibility, timing and catch-up. The calendar uses age bands from the [Indian Ministry of Health routine immunization manual](https://www.mohfw.gov.in/sites/default/files/Routine%20Immunization%20Manual%20For%20Health%20Workers.pdf#page=42) and the [2026 HPV programme](https://www.pib.gov.in/PressReleasePage.aspx?PRID=2241079). It does not automatically update when guidance changes.
3. Attach one JPG, PNG or PDF per dose up to 450 KB. Only attach trusted files. Storage capacity depends on the device. Save a fresh encrypted backup after changes and restore it only in 2.0 or later. **Card** downloads a private PNG summary for the selected child in the current language. The summary is not an official certificate.
4. Enable **Alerts** for all children on this device. Android schedules approximate local reminders around 9 am. Allow notification permission. Device power controls, force-stop or denied permissions can interrupt reminders. The website checks while the diary is open and unlocked. Background browser tabs can be suspended. Reminder dates and a local account identifier are kept outside the encrypted record on Android for scheduling. The visible notification is generic. **Calendar** exports generic ICS events for a single child. Past dates are grouped today. Your external calendar controls alarms and syncing. Remove old imports before reimporting after changes.
5. In **ASHA worker → Child vaccinations**, save a given dose with birth date, reopen the saved entry, choose **Sign saved dose**, match the documented dose, and share the JSON only with the intended family. Compare the displayed code in person. In **Patient / Family → Vaccines**, record the matching dose with the actual date, then reopen it, choose the signed file, and check the worker, original dose and code. Confirmation checks a signature from a local account, not government credentials or clinical validity. A self-registered account is not proof of employment. The worker signing key stays inside the encrypted account and backup. Protect that backup and password. Card, signed JSON, certificate and calendar downloads are unencrypted.

## Fieldwork dashboards

Open Home after login. Tap Today, This month or Due now to open the corresponding list. Search for tools in English or Telugu. Switching languages during entry preserves unsaved fields on the same screen. The progress bar tracks required fields. Animations respect the device’s reduced motion preference. Patients and Families are based on household visits. Use Revisit to retain identity and use a family code to distinguish households at a shared address. Patient history can prefill pregnancy and vaccination entries. Separate register entries alone do not create household visits.

The pregnancy register requires registration date, name, age, village, address and follow-up status. Record clinical information only as documented by authorized staff. The field selection draws on [NHM Annexure 2B](https://nhm.gov.in/New_Updates_2018/NHM_Components/Immunization/Guildelines_for_immunization/Mission_Indradhanush_Guidelines.pdf#page=76). This is a prototype for local review. It does not determine risk or calculate due dates. Update the next appointment after each check-up.

Calendar shows entered follow-ups and expected delivery dates. Child vaccinations track scheduled, given and deferred doses. Medicines tracks receipts and distribution by batch and unit. Attendance tracks one entry per day. Monthly reports summarize activity and disease statistics count visits by recorded disease text and village. Older visits without a village use the worker area. Register exports use the active language and filters. The original six-column monthly visit export remains in English.

An older APK is archived in [downloads/archive](downloads/archive). Back up your existing register before updating. Uninstalling the app can erase local data.

## Record a visit

1. Open the app and select **Worker demo** or select **Create new user**. Enter your worker name, code, village, username and password. To open a register made before 1.3, log in with the worker code and existing password.
2. Choose **New visit**. Use **Same home** to reuse the address or **Revisit** to start another visit for a person. Record current details each time.
3. Choose **Excel**, select the reporting month, review the rows and download the workbook. Each visit gets its own row, including repeat visits.

The six export columns are Name, Father/Husband Name, Age, Address, Disease and Medicine. The visit date selects the month but stays in the app.

**Excel exports are unencrypted.** Only use approved storage and sharing channels. Use **Settings** to save encrypted backups. Restoring a backup requires the original password and a new username. It leaves existing users unchanged. Keep a copy of that password in a safe place.

## Screens

Mobile browser previews with fictional data

<img src="docs/new-login.png" width="300" alt="Login screen"> <img src="docs/new-signup.png" width="300" alt="Telugu registration form">

## Build from source

The ready-to-use HTML and APK are included. For development on Windows, use PowerShell 7 and Node.js 22 or later.

~~~powershell
cd AshaRegister
npm ci --ignore-scripts
npm run build
cd ../AshaAndroid
./build.ps1
~~~

The browser build uses layout.txt, JSZip and the included base workbook. The optional template.mjs and blank.mjs scripts require @oai/artifact-tool only when regenerating the base workbook or blank template.

The Android build expects JDK 21 on PATH and the Android SDK under the Windows user profile with platform 36 and Build Tools 36.0.0. It packages the web interface with native SQLite and Android file picker support. The output is AshaAndroid/build/ASHA-Register.apk. A fresh build creates its own local signing key. Updating an existing installation requires its original signing key. Keep that key private and backed up separately.

## Database and verification

- [Local PostgreSQL development setup](AshaDatabase/README.md) includes the schema, monthly query and transaction-based tests. The PostgreSQL database is independent of the phone and browser. No cloud hosting or sync is configured.
- The PowerShell scripts in tests use Chrome and a matching ChromeDriver. Pass the executable path with -DriverPath. They use fictional data and simulate Android storage and file handling. Test native functions on an actual device before deployment.
- The browser and Android builds use JSZip 3.10.1. License text is embedded in the HTML files.

## Render static site

The root render.yaml defines a static site. Run node deploy/build.cjs from the repository root to prepare dist/index.html. Only the web app is published. No APK, database, backup or server credentials are required. The build restricts the page to its bundled scripts and allows the same-origin alert service worker.

Select the main branch, build with node deploy/build.cjs and publish dist. For a Blueprint deployment, choose the root render.yaml. The Blueprint uses manual deployments after the initial build.

A hosted URL starts with its own browser storage. It cannot read Android or local HTML records automatically. Test with fictional data. Loading the site requires a connection. The standalone download remains available for offline use.
