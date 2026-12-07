# Code signing policy

Flight Ledger is applying for **free code signing provided by [SignPath.io](https://about.signpath.io/), certificate by [SignPath Foundation](https://signpath.org/)**. Windows releases produced with this service will show SignPath Foundation as the certificate publisher. Flight Ledger's Windows installer metadata identifies the project publisher as LogovoChertil by Adrian_Demoner.

- Committer and reviewer: [AdrianDem](https://github.com/AdrianDem), repository owner and maintainer. The maintainer reviews external contributions.
- Release approver: [AdrianDem](https://github.com/AdrianDem). Each signing request requires approval for the specific build and commit through SignPath.
- Maintainers must use multi-factor authentication for both their GitHub and SignPath accounts.

The Windows installer is built from the public repository on GitHub-hosted runners. The signing configuration restricts signing to the Flight Ledger NSIS installer with the release's version. The release job checks the returned installer's Authenticode signature, timestamp, and publisher before publishing it.

## Privacy

Flight Ledger stores character sheets and maps locally and has no telemetry, account service, or automatic data uploads. Export and map sharing are initiated by the user. The app opens external reference links only when selected. The optional update check requests public release information from the GitHub API without sending character sheets or maps. Update downloads open in the system browser. The Windows installer may use Microsoft's [WebView2 Runtime installer](https://developer.microsoft.com/microsoft-edge/webview2/) if that system component is missing. See the [Microsoft Privacy Statement](https://privacy.microsoft.com/privacystatement) for Microsoft's services.
