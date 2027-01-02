# Changelog

What changes for the people who use or host Versalia. Format: [Keep a Changelog](https://keepachangelog.com/), versions: [SemVer](https://semver.org/). The section of a version becomes the notes of its release on GitHub.

## [1.0.0] - 2027-01-02

The first numbered version. Before it, the site only changed upper and lower case.

### Added

- A list of tools, and a menu to go from one to another
- Compare texts: the differences between two texts, line by line and word by word
- Format JSON, XML and TOML: tidy up the text, or find the line and column of a mistake. Values and comments stay as written
- One Docker image with everything inside, to host the site

### Changed

- The case converter moved to its own address, such as `/en/text-case/`. `/en/` is now the list of tools
- A server that runs the old site has to be moved by hand, once: see [DEPLOY.md](https://github.com/sidussoftware/versalia/blob/v1.0.0/DEPLOY.md#moving-from-the-old-setups)
