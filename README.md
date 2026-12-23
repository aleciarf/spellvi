# Bé học tiếng Việt — Ink-blue Playroom

A self-contained Vietnamese phonics and vocabulary learning website. No build process, database, API key, or Node.js dependency is needed. All artwork, fonts, recorded vocabulary and spelling audio are included.

## Deploy via GitHub and Cloudflare Pages (recommended)

1. Extract this ZIP. Create a GitHub repository and upload the **contents** of the extracted folder, including its subfolders. Keep `index.html` at the repository root. If you use Git, commit the included `.nojekyll` and `.gitignore` too.
2. In the Cloudflare dashboard, open **Workers & Pages** → **Create application** → import an existing Git repository.
3. Connect the GitHub repository and use these settings:

| Setting | Value |
| --- | --- |
| Production branch | main (or your repository's actual default branch) |
| Framework preset | None |
| Build command | Leave blank |
| Build output directory | . (repository root) |
| Root directory | Leave blank (repository root) |
| Environment variables | None |

4. Save and deploy. Subsequent pushes to your production branch update the site.

Official guide: https://developers.cloudflare.com/pages/configuration/build-configuration/

## Deploy directly to Cloudflare without GitHub

In Workers & Pages, create a Pages project using **Drag and drop your files**. Upload this ZIP (or the extracted folder containing index.html at its root) and deploy.

Guide: https://developers.cloudflare.com/pages/get-started/direct-upload/

## GitHub Pages only (optional)

In the repository's Settings → Pages, select **Deploy from a branch**. Select the default branch (usually main) and **/ (root)**. Save. The package includes .nojekyll because this is a plain static website.

Guide: https://docs.github.com/en/pages/getting-started-with-github-pages/configuring-a-publishing-source-for-your-github-pages-site

## Test on a local computer

Extract the whole archive first. For reliable browser storage and audio, serve the extracted folder over HTTP rather than opening a file:// URL.

If Python 3 is installed, open a terminal in the extracted folder:

```bash
python -m http.server 8000
```

Then open http://localhost:8000/.

## Data saved on the device

- Progress, learned words, rewards and coloring layers are automatically saved in the current browser's local storage.
- Open **Dữ liệu của bé** on the home screen. **Lưu trên thiết bị** saves the current state; **Tải bản sao (.json)** downloads a portable backup; **Chọn bản sao** lets you select and confirm restoration of an existing backup.
- A restore replaces the current device data. Back up the current state before restoring a different backup.
- Browser storage belongs to the site's origin and browser profile. Switching from the old hosted site to the GitHub Pages or Cloudflare address does NOT automatically transfer data. First export a JSON backup from the old site's data screen, then import it at the new address.
- Private browsing, storage limits, clearing site data, or device loss can remove browser-local saves. Keep a separate backup. Do not commit student backup JSON files to a public repository.
- No student accounts, analytics, cloud synchronization, or remote student data storage are included.

## Included assets

`art/` — Playroom illustrations and interface icons  
`fonts/` — HP001 Vietnamese handwriting font and Nunito (with Nunito license file)  
`audio/` — practice fragment recordings and short vocabulary recordings  
`treasure/speech/` — original guided spelling recordings

Unrecorded syllables use the browser's Vietnamese speech synthesis voice when available. Confirm you have the right to redistribute the supplied HP001 font before making the repository or site public.

## Source layout

`index.html` — main interface and navigation  
`game.js` — practice, quiz, rewards, audio, confetti, progress  
`learn.js`, `learn-view.js`, `learn.css` — phonics charts  
`color.js`, `color.css` — coloring activity  
`device.js`, `device.css` — local storage, backup and restore  
`playroom.css` — shared theme and responsive layout

The archive does not include private hosting configuration, credentials, or any student's saved data.
