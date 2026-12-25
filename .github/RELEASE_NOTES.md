**This version has its own add-on ID**, so that it is no longer replaced by updates of the original Thunderbird Conversations. Thunderbird treats it as a different add-on:

1. Note your settings, they are not carried over
2. Remove the old version (or the original Thunderbird Conversations), as both must not be active at the same time
3. Install this version and set your preferences again

Changes:

- Save attachments, including "save all", in standalone message windows
- Fix handling appointment invitations
- Wrap long subjects in the vertical, tab and standalone views, up to five lines
- Refresh the conversation layout after resizing
- Fix detecting whether the selected thread is expanded
- Handle clicks on links in tabs when Thunderbird doesn't
- Find QNotes for message ids containing slashes
- Don't break non-ASCII characters when quoting long messages
- Only wait once for quotes which have no height
- Respect the phishing detection preference
- Only offer to unmark junk for a single message
- Get the preferences in parallel on startup
