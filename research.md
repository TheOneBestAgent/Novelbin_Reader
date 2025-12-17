# NovelBin API Research

## Overview
This document contains research on NovelBin's API and how to fetch books from the platform.

## References
- [LNReader GitHub Repository](https://github.com/lnreader/lnreader.git)
- [NovelBin Website](https://novelbin.com/)
- [LNReader Plugins](https://raw.githubusercontent.com/LNReader/lnreader-plugins/plugins/v3.0.0/.dist/plugins.min.json)

## NovelBin Plugin Information
From the LNReader plugins list, we found the following information about the NovelBin plugin:

```json
{
  "id": "novelbin",
  "name": "Novel Bin",
  "site": "https://novelbin.com/",
  "lang": "English",
  "version": "2.1.2",
  "url": "https://raw.githubusercontent.com/lnreader/lnreader-plugins/plugins/v3.0.0/.js/src/plugins/english/NovelBin[readnovelfull].js",
  "iconUrl": "https://raw.githubusercontent.com/lnreader/lnreader-plugins/plugins/v3.0.0/public/static/multisrc/readnovelfull/novelbin/icon.png"
}
```

## Key Findings
- NovelBin is supported by the LNReader app via a plugin
- The plugin uses the "readnovelfull" source framework
- The plugin version is 2.1.2
- The plugin is written in JavaScript

## Next Steps
1. Analyze the NovelBin plugin source code to understand the API endpoints
2. Identify the book fetching mechanism
3. Determine the book format and content structure
4. Plan the integration approach for our web app

## Implementation Plan
Based on the LNReader plugin, we will:
1. Create a backend service to fetch books from NovelBin
2. Implement the same API endpoints as the LNReader plugin
3. Store the fetched books in a local database
4. Provide an API for the frontend to access the books

## Notes
- The LNReader plugin uses a "readnovelfull" source framework
- The plugin fetches book metadata and content from NovelBin
- The plugin supports searching for books and fetching chapter content