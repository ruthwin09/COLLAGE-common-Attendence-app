# Campus Roll

A responsive attendance web app for Indian schools and colleges. One owner manages multiple institutions. Node.js 24.2+ and built-in SQLite. No npm install required.

## Run locally

From the repository folder in Windows PowerShell run `.\Start.ps1`. On first launch choose a private 12–128 character password. Open http://127.0.0.1:3000 and sign in as **admin**. If scripts are restricted, set ADMIN_PASSWORD privately in the process environment on first run and run `node server.mjs`. Changing this variable later does not reset the stored password.

Run `node test.mjs` for isolated integration checks with an in-memory database and fake SMS provider.

## Onboard a client

1. Add an institution with a unique name and a dark brand colour for white button text.
2. Create faculty and student accounts with globally unique login IDs. Share credentials privately. Enter the same section text including case for everyone in the class, e.g. CSE-3B. One section per account. Use the student's verified mobile in international format.
3. Faculty publish a PDF up to 5 MB. It replaces the current section timetable. Students refresh to download the latest file.
4. Choose either Full day or consistent period names (P1, P2 etc.) across faculty. Every submitted roll counts equally toward attendance. Dates use IST. Mark everyone and confirm carefully. Rolls are locked after submission. Different period names create separate rolls.
5. Students see their own percentage and history. The owner can refresh to see SMS counts.

## SMS

Set TWILIO_SID (account SID), TWILIO_TOKEN (auth token) and TWILIO_FROM (approved SMS sender) through the host's secret manager. Restart the server. Verify recipient consent, local sender registration and Indian DLT template requirements with your provider before going live. Adjust the message in sms.mjs to match approved wording.

Without configuration absences queue locally. **Enabling credentials also sends previously queued alerts.** Use a separate empty database for real deployments after demos. Each absence generates one job, including separate absent periods. The worker processes one job every two seconds. Accepted means the provider accepted the request. Check delivery in Twilio. Reconcile failed, unknown or interrupted sending records manually against provider logs before retrying. No automatic resend.

## Hosting and limits

Local pilot only. For mobile access deploy behind an HTTPS reverse proxy to 127.0.0.1:3000 with SECURE_COOKIE=1, request size limits allowing 7.1 MB JSON, and rate limiting. Run a single process with persistent storage. Sessions expire after eight hours or restart. Default database is data/campus.sqlite. Set DB to a private persistent path for a dedicated client deployment. Keep secrets, database files and backups outside public source control.

Before handling real student data, test on target devices, review privacy and retention policies, protect and back up the database, validate uploaded PDFs with a scanner and establish account recovery, revocation and audited attendance correction procedures. The current UI has no reset, removal or correction controls. The PDF check only verifies size and basic markers.
