# Geocaching Friends Logs

<img src="icons/icon128.png" alt="Geocaching Friends Logs icon" width="96" height="96" />

[![CI](https://github.com/rfsbraz/Geocaching.com-Friends-Logs/actions/workflows/ci.yml/badge.svg)](https://github.com/rfsbraz/Geocaching.com-Friends-Logs/actions/workflows/ci.yml)
[![Chrome Web Store Users](https://img.shields.io/chrome-web-store/users/bgildcbomgimjfoblhlhmaehaeieeaam)](https://chrome.google.com/webstore/detail/geocachingcom-friends-log/bgildcbomgimjfoblhlhmaehaeieeaam)
[![Firefox Add-on Users](https://img.shields.io/amo/users/geocaching-friends-logs)](https://addons.mozilla.org/firefox/addon/geocaching-com-friends-logs/)
[![Edge Add-ons Users](https://img.shields.io/badge/dynamic/json?label=Edge%20Add-ons%20Users&query=activeInstallCount&url=https%3A%2F%2Fmicrosoftedge.microsoft.com%2Faddons%2Fgetproductdetailsbycrxid%2Fddbfbobfccafkoabbcmpkbpofbkfgikc)](https://microsoftedge.microsoft.com/addons/detail/ddbfbobfccafkoabbcmpkbpofbkfgikc)
[![Opera Add-ons](https://img.shields.io/badge/Opera%20Add--ons-listed-c70000)](https://addons.opera.com/en/extensions/details/geocachingcom-friends-logs/)
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](https://opensource.org/licenses/MIT)

A browser extension that displays your friends' geocaching logs at the top of every cache listing page. Never scroll through hundreds of logs again - instantly see which friends have visited a cache and what they thought about it.

![Before and after: friends' logs mixed in the logbook, then pinned on top](store-listing/assets/demo-before-after.gif)

_Before/after from the extension's real inject UI on a local cache-page fixture, with fictional names and logs. Edge users come from the public Add-ons API; Opera has no public users badge, so that badge is count-free._

## Features

- **Friends logs first** - Your friends' logs appear at the top of cache pages
- **Your own logs** - Optionally display your own logs separately
- **Configurable limits** - Choose to show 5, 10, 20, 50, or 100 friend logs
- **Clean design** - Matches the native Geocaching.com interface
- **Privacy-focused** - No data collection, all preferences stored locally
- **Tells you when it breaks**: if Geocaching.com changes and the logs can't load, a small banner says so and links to a prefilled bug report

### Screenshots

| Your own logs                                                                     | Display preferences                                                                     |
| --------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------- |
| ![Your own log in a separate section](store-listing/assets/en-2-own-1280x800.png) | ![Friends, own logs and display limit](store-listing/assets/en-3-settings-1280x800.png) |

[Browse all English and Portuguese screenshots, icons and promotional assets](store-listing/design/README.md).

## Installation

### Browser Extension Stores (Recommended)

- **Chrome**: [Chrome Web Store](https://chrome.google.com/webstore/detail/geocachingcom-friends-log/bgildcbomgimjfoblhlhmaehaeieeaam)
- **Firefox**: [Firefox Add-ons](https://addons.mozilla.org/firefox/addon/geocaching-com-friends-logs/)
- **Edge**: [Edge Add-ons](https://microsoftedge.microsoft.com/addons/detail/ddbfbobfccafkoabbcmpkbpofbkfgikc)
- **Opera**: [Opera Add-ons](https://addons.opera.com/en/extensions/details/geocachingcom-friends-logs/)
- **Brave**: Install from the [Chrome Web Store](https://chrome.google.com/webstore/detail/geocachingcom-friends-log/bgildcbomgimjfoblhlhmaehaeieeaam) (Brave supports Chrome extensions natively)

### Manual Installation

#### Chrome (incl. Brave) / Edge / Opera

1. Download the latest release for your browser from the [Releases page](https://github.com/rfsbraz/Geocaching.com-Friends-Logs/releases)
   - For Brave, download the Chrome/Chromium release zip.
2. Unzip the file
3. Open your browser's extension page:
   - Chrome: `chrome://extensions`
   - Edge: `edge://extensions`
   - Opera: `opera://extensions`
   - Brave: `brave://extensions`
4. Enable "Developer mode" (toggle in top right)
5. Click "Load unpacked" and select the unzipped folder

#### Firefox

1. Download the Firefox `.xpi` file from the [Releases page](https://github.com/rfsbraz/Geocaching.com-Friends-Logs/releases)
2. Open Firefox and navigate to `about:addons`
3. Click the gear icon and select "Install Add-on From File..."
4. Select the downloaded `.xpi` file

## Usage

1. Sign in to [Geocaching.com](https://www.geocaching.com) and visit a cache page. A free Basic account works.
2. Matching logs from your friends appear above the regular logbook. If no friends have logged the cache, no empty section is added.
3. Click the extension icon to customize settings:
   - Toggle your own logs visibility
   - Toggle friends logs visibility
   - Set the maximum number of friend logs to display

## Development

### Prerequisites

- Node.js 18+
- npm

### Setup

```bash
# Clone the repository
git clone https://github.com/rfsbraz/Geocaching.com-Friends-Logs.git
cd Geocaching.com-Friends-Logs

# Install dependencies
npm install
```

### Commands

```bash
# Run linting
npm run lint

# Fix linting issues
npm run lint:fix

# Check formatting
npm run format:check

# Fix formatting
npm run format

# Validate build
npm run build

# Create extension zip
npm run build:zip
```

### Loading for Development

1. Run `npm run build` to validate the extension
2. Open your browser's extension page:
   - Chrome: `chrome://extensions`
   - Edge: `edge://extensions`
   - Firefox: `about:debugging#/runtime/this-firefox`
   - Opera: `opera://extensions`
   - Brave: `brave://extensions`
3. Enable "Developer mode" (not required for Firefox)
4. Click "Load unpacked" (or "Load Temporary Add-on" in Firefox) and select the project folder
5. Make changes and reload the extension to see updates

## Contributing

Contributions are welcome! Please read our [Contributing Guide](CONTRIBUTING.md) for details on how to submit pull requests.

## Security

For security concerns, please see our [Security Policy](SECURITY.md).

## License

This project is licensed under the MIT License - see the [LICENSE](LICENSE) file for details.

## Acknowledgments

- [iCheck](http://icheck.fronteed.com/) for the checkbox styling
- All the geocachers who provided feedback and feature requests

## Support

If you find this useful and want to support development, you can [buy me a coffee](https://buymeacoffee.com/rfsbraz) - no pressure at all, just a nice way to say thanks.
