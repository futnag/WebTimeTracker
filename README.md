# Web Time Tracker Chrome Extension

A privacy-focused Chrome extension that tracks time spent on websites with usage limits and detailed statistics.

## Features

- **Precise Time Tracking**: Track active time on websites with activity detection
- **Usage Limits**: Set daily limits for specific domains with progressive warnings
- **Privacy Protection**: Sanitize URLs and exclude sensitive domains
- **Detailed Statistics**: View daily, weekly, and monthly usage patterns
- **Multi-language Support**: Available in English and Japanese

## Development

### Prerequisites

- Node.js (v16 or higher)
- npm or yarn
- Chrome browser for testing

### Setup

1. Clone the repository
2. Install dependencies:
   ```bash
   npm install
   ```

3. Build the extension:
   ```bash
   npm run build
   ```

4. Load the extension in Chrome:
   - Open Chrome and go to `chrome://extensions/`
   - Enable "Developer mode"
   - Click "Load unpacked" and select the project directory

### Development Workflow

- `npm run build` - Build the extension once
- `npm run watch` - Build and watch for changes
- `npm run clean` - Clean the dist directory

## Project Structure

```
src/
├── background/          # Service Worker files
├── content/            # Content scripts
├── popup/              # Extension popup interface
├── options/            # Settings page
└── utils/              # Shared utilities
```

## License

MIT License - see LICENSE file for details.