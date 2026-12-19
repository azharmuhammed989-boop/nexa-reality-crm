# Nexa Reality CRM

A browser-based real estate CRM for an individual agent tracking property sales and rentals. It uses Indian rupees, monthly rental amounts and local calendar dates. The app has no runtime dependencies, remote fonts, tracking or external API calls.

## Getting started

1. Download and extract the project. Open **index.html** in a modern browser to try the fictional demo.
2. Choose **Use my workspace** for an empty, persistent workspace. Demo edits are temporary.
3. In **Properties**, add a listing, owner details, transaction type, asking price and availability.
4. In **Leads**, add a client, budget, area and next follow-up date. Optionally link the client to one listing. Multiple clients can share a listing.
5. Open **Follow-ups** to see overdue work first. Click a lead to move the date or complete the reminder. Won and lost leads stay in your records and leave the queue.

The dashboard counts active leads, follow-ups due through today and available listings. Open any row to edit it. Removing a property keeps its leads and clears their links. Changing a lead's stage does not change listing availability.

## Storage and privacy

For a consistent local address, run the following from the extracted project folder with Python 3 and visit [the local CRM](http://127.0.0.1:8765). Keep this folder free of private files.

```sh
python -m http.server 8765 --bind 127.0.0.1
```

The workspace uses localStorage on the current browser profile and origin. Local file storage behavior varies by browser. Changing the file path, hostname or port can open a separate workspace. Clearing site data or using a private window can erase records. Reminders appear inside the app only. There is no server database, sign-in, encryption, background notification or cross-device sync.

Use a protected device and a dedicated local origin. Anyone with access to the browser profile can view saved data. Keep personal data out of public code, issue reports, screenshots and shared hosting. All bundled examples are fictional.

### Moving or restoring data

Open **Backup** and select **Download backup**. Store the plain-text JSON outside this project in a secure location. To migrate, open **Use my workspace** in the destination browser and choose the JSON file under **Backup**. Check the counts before confirming. Restore replaces the selected workspace. It does not merge records. Browser storage limits apply.

## Development

- `index.html` and `style.css` define the responsive shell and layout. The skyline illustration is an SVG.
- `model.js` holds validation, local date rules, reminder ordering and the demo dataset.
- `app.js` contains rendering, editing, filtering and backup handling.
- Run `node --test` with Node.js 20 or later for the data tests.
- Optionally run the browser tests with Python 3, Playwright and Chromium.

```sh
python -m pip install playwright
python -m playwright install chromium
python tests/browser.py
```

The smoke test creates isolated browser profiles and uses only synthetic records. Set CHROMIUM_PATH to use an existing Chromium executable.

## Contributing

Describe the workflow and steps to reproduce a bug with fictional data. For a pull request, include the relevant tests and check both a narrow phone and a desktop layout. Keep exported backups, credentials and client data out of Git.

## License

[MIT](LICENSE)
