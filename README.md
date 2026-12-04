# Depolish

Browser app that uses Gemini to rewrite clean code in a messier, human style while aiming to keep behavior the same.

## Run
Open `index.html` in a browser (internet needed for the CDN scripts), then add your own
[Gemini API key](https://aistudio.google.com/apikey). The key is stored in your browser's localStorage. Never commit it.

## Layout
- `index.html` - markup
- `css/styles.css` - styles
- `js/` - plain scripts sharing global scope; load order in `index.html` matters

## Limits
- Output is not executed or tested by the app. Test it yourself.
- No guarantee against any detector or reviewer.
- If your school, employer or project requires AI disclosure, follow that.
