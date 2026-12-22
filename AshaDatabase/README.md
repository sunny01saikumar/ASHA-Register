# ASHA Register — local development

The Android APK uses SQLite on each phone. Each installation holds one worker profile and that worker's visits. An app passphrase unlocks the register. Registration here does not verify an employee's identity. Use Settings to add a name to an older register. The app uses no database connection string.

Before updating, export an encrypted backup from Settings and retain its passphrase separately. Install the signed update over the existing app. Uninstalling may erase data. Unlocking an older register migrates it locally. Excel downloads contain unencrypted personal information.

## Local PostgreSQL

This separate development database is empty. No synchronization or network service connects it to phones. Do not use real patient records during development.

Run local.ps1 with PowerShell from the Windows user who created the cluster. The script starts the isolated PostgreSQL 18 cluster on 127.0.0.1 port 55487, runs the transaction tests and stops the instance. The database name is asha_register. Credentials in admin.protected use Windows user protection. Keep the cluster and credential files private. Never distribute them with the APK.

* schema.sql defines asha.workers and asha.patient_visits.
* verify.sql checks worker isolation, duplicate device IDs and pending registrations with temporary records rolled back at the end.
* monthly.sql is a parameterized six-column report. Bind a worker UUID and a date in the reporting month.
* The desktop tables contain ordinary data columns. The protected admin password does not encrypt their contents.

## Before any future shared deployment

Obtain approval for the region and handling of patient data. A trusted backend must authenticate workers, supply a verified unique subject and use a restricted database role without ownership or BYPASSRLS. Database owners can bypass the row policies. Do not give workers direct SQL access. Set asha.subject with transaction-local set_config on every transaction using the authenticated identity. A separate administrator must approve registrations. The schema does not provision login accounts or expose an API.
