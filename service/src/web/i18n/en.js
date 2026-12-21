// English texts of the stats service. Every key here exists in pt.js too (a test checks it). The texts of the report
// itself and of the file errors come from the web viewer (viewer/js/i18n).
const contactOf = ({ email }) => (email ? `<a href="mailto:${email}">${email}</a>` : 'the issues page of the source code repository');
const operatorOf = ({ name }) => name || 'the maintainer of the Tennis app';

const privacy = (operator) => [
  {
    title: 'Who is responsible',
    paragraphs: [
      `Tennis Stats is a free service run by ${operatorOf(operator)}, the controller of your data. To ask anything about your data or to use your rights, write to ${contactOf(operator)}.`,
    ],
  },
  {
    title: 'What we keep',
    paragraphs: [
      'Your email address, to send sign in links, and the display name you choose. Nothing else about you: no password, no phone, no address, no birth date.',
      'The matches you upload: the score, every point, the statistics, the times, steps, distance and calories read from the activity file, and the opponent name if you type one. The file itself is read and discarded; only the report taken from it is kept.',
      'Heart rate and the positions on the court measured by the GPS of the watch are health and location data. They are kept only if you give the separate consent for them. Without it, every match is saved without them.',
      'Cookies that the service needs to work: one for your session, one that protects the forms, your language and, when ads exist, your ad choice. None of them tracks you on other sites.',
    ],
  },
  {
    title: 'Why, and on what legal basis',
    paragraphs: [
      'Your email, name and matches are used only to provide the service you asked for (Brazilian LGPD article 7, V; GDPR article 6(1)(b)).',
      'Heart rate and GPS are kept only with your specific and explicit consent (LGPD article 11, I; GDPR article 9(2)(a)), which you can withdraw at any time in your account.',
      'Ads, when they exist, are shown only if you accept them (consent). If you decline, no ad and no ad cookie is ever loaded.',
    ],
  },
  {
    title: 'Who else handles your data',
    paragraphs: [
      'Your data is never sold, rented or shared for marketing. These providers process it only to run the service: Oracle Cloud (the server, in Brazil), Tailscale (the encrypted connection to the server), Cloudflare R2 (encrypted backups), and an email provider (Brevo) that delivers the sign in links.',
      'If ads are turned on and you accept them, Google AdSense shows them and may use cookies under its own policy (policies.google.com/technologies/ads). Data may then be processed outside Brazil.',
    ],
  },
  {
    title: 'How long',
    paragraphs: [
      'Your data stays until you delete it. Deleting a match or the account removes it from the database at once; encrypted backups roll over and forget it within 32 days. Sign in links expire after 15 minutes and sessions after 30 days.',
    ],
  },
  {
    title: 'Your rights',
    paragraphs: [
      'In your account you can see and correct your name, download everything we keep in one file, withdraw the health data consent (heart rate and GPS are then removed from every saved match) and delete the account with all its data. You may also complain to the data protection authority (ANPD in Brazil, or the authority of your country).',
    ],
  },
  {
    title: 'Security and age',
    paragraphs: [
      'Connections use HTTPS, sign in needs no password, and only hashes of sign in links and sessions are stored. The service is meant for people aged 16 or older.',
      'If this policy changes, you will be asked to read and accept it again before you go on.',
    ],
  },
];

const terms = (operator) => [
  {
    title: 'The service',
    paragraphs: [
      `Tennis Stats keeps the matches you record with the Tennis app for Garmin watches and shows their history, trends and comparisons. It is free, run by ${operatorOf(operator)}, and its source code is open under the MIT license.`,
    ],
  },
  {
    title: 'Your account',
    paragraphs: [
      'You sign in with a link sent to your email; keep access to that email safe. Upload only activity files that are yours. If you type the name of an opponent, use a name they would agree to, or a nickname.',
    ],
  },
  {
    title: 'Fair use',
    paragraphs: [
      'Do not try to break, overload or misuse the service, nor to reach the data of other people. Accounts that do may be closed.',
    ],
  },
  {
    title: 'No warranty',
    paragraphs: [
      'The service is offered as it is, without any warranty of availability or accuracy, and may change or end. Keep your own copy of anything important: the export in your account gives you all your data at any time.',
    ],
  },
  {
    title: 'Law',
    paragraphs: ['These terms follow the laws of Brazil. Questions: write to ' + contactOf(operator) + '.'],
  },
];

export default {
  locale: 'en',
  htmlLang: 'en',
  brand: 'Tennis Stats',
  skip: 'Skip to the content',
  switchLanguage: 'Português',
  switchLanguageLabel: 'Mudar o idioma para português',
  themeLight: 'Light',
  themeDark: 'Dark',

  nav: { label: 'Main', history: 'History', upload: 'Upload', account: 'Account' },
  footer: {
    note: 'Tennis Stats is free and open source. Your data is never sold.',
    privacy: 'Privacy',
    terms: 'Terms',
    ads: 'Ad preferences',
    viewer: 'Free viewer',
    source: 'Source code',
  },
  units: { minutes: (value) => `${value} min`, none: 'n/a' },

  home: {
    title: 'Every match you play, saved and compared',
    lead: 'Keep the reports of the matches you record with the Tennis app on your Garmin watch, follow how your game changes over time and compare matches side by side.',
    signIn: 'Sign in with your email',
    viewer: 'Open one file without an account',
    privacy: 'No password. Heart rate and GPS are kept only if you say so. Your data is never sold.',
    features: [
      { title: 'History', text: 'Every match and practice in one list, with filters by date, opponent and result.' },
      { title: 'Trends', text: 'Points won, first serve and break points over your last matches.' },
      { title: 'Compare', text: 'Pick two or more matches and see every statistic side by side.' },
    ],
  },

  login: {
    title: 'Sign in',
    lead: 'Type your email and we send you a link that signs you in. The first time, it also creates your account.',
    emailLabel: 'Email',
    send: 'Send me the link',
    noPassword: 'There is no password to remember. The link works once, for 15 minutes.',
    sentTitle: 'Check your email',
    sentText: (email) => `We sent a sign in link to <b>${email}</b>. Open it on this device to go on.`,
    sentHint: 'Nothing arrived after a few minutes? Look in the spam folder, or ask for a new link.',
    verifyTitle: 'Sign in to Tennis Stats',
    verifyText: 'Press the button to finish signing in on this device.',
    verifyButton: 'Sign in',
    invalidTitle: 'This link does not work anymore',
    invalidText: 'Sign in links work once and only for 15 minutes. Ask for a new one.',
    again: 'Ask for a new link',
  },
  email: {
    subject: 'Your sign in link for Tennis Stats',
    body: (link) => `Hello,\n\nOpen this link to sign in to Tennis Stats. It works once, for 15 minutes:\n\n${link}\n\nIf you did not ask for it, ignore this message: nobody can sign in without opening the link.\n`,
    preheader: 'Your link to sign in. It works once, for 15 minutes.',
    title: 'Sign in to Tennis Stats',
    lead: 'Tap the button below to sign in. The first time, it also creates your account.',
    button: 'Sign in',
    validity: 'The link works once, for 15 minutes.',
    fallback: 'Button not working? Copy this link into your browser:',
    ignore: 'Did not ask for it? Ignore this message: nobody can sign in without opening the link.',
    tagline: 'Score and match stats from your Garmin device, saved and compared.',
    site: 'Open Tennis Stats',
    privacy: 'Privacy',
    source: 'Open source on GitHub',
  },

  welcome: {
    title: 'Welcome',
    lead: 'Two quick choices before your first match.',
    nameLabel: 'Your name',
    nameHint: 'Shown on your reports as the watch owner. A first name or a nickname is enough.',
    termsTitle: 'Terms of use',
    termsLabel: 'I have read and accept the <a href="/terms" target="_blank">terms of use</a> and the <a href="/privacy" target="_blank">privacy policy</a>.',
    healthTitle: 'Heart rate and GPS (optional)',
    healthText: [
      'Your activity files hold your heart rate and the positions on the court measured by the GPS of the watch. The law treats them as sensitive health and location data.',
      'With your consent, Tennis Stats keeps them so your reports show the heart rate charts and the court map. Without it, your matches are saved without them, and everything else works the same.',
    ],
    healthLabel: 'I consent to Tennis Stats keeping the heart rate and the GPS court positions of the matches I upload.',
    healthNote: 'You can change this at any time in your account. Withdrawing removes them from every saved match.',
    submit: 'Start',
  },

  upload: {
    title: 'Save matches',
    lead: 'Drop the files Garmin Connect exports, one match or many at once.',
    dropTitle: 'Drop .fit or .zip files here',
    dropOr: 'or',
    choose: 'Choose files',
    opponentLabel: 'Opponent (optional)',
    opponentHint: 'Used for every match of this upload. You can change it later on each match.',
    submit: 'Save',
    busy: 'Reading the files...',
    healthOn: 'Heart rate and GPS will be kept, as you allowed.',
    healthOff: 'Heart rate and GPS will not be kept. You can allow them in your account.',
    resumed: 'Up to 10 files of up to 5 MB each. Parts of one resumed match are joined into one match.',
    resultTitle: 'Upload finished',
    saved: (count) => (count === 1 ? '1 activity saved' : `${count} activities saved`),
    duplicates: (count) => (count === 1 ? '1 activity was already saved' : `${count} activities were already saved`),
    failed: (count) => (count === 1 ? '1 file could not be saved' : `${count} files could not be saved`),
    open: (id) => `Open activity ${id}`,
    another: 'Upload more',
    savedOne: 'Match saved.',
    duplicateOne: 'You had already saved this activity, so here it is.',
  },

  history: {
    title: 'History',
    lead: 'Your saved matches and practices, newest first.',
    upload: 'Save matches',
    filters: 'Filters',
    from: 'From',
    to: 'To',
    kind: 'Type',
    kinds: { '': 'All', match: 'Matches', practice: 'Practices' },
    result: 'Result',
    results: { '': 'All', won: 'Won', lost: 'Lost', open: 'Unfinished' },
    opponent: 'Opponent',
    apply: 'Apply',
    clear: 'Clear',
    trendsTitle: 'Trends',
    trendsHint: 'Your numbers over the matches of this list, oldest on the left.',
    trendSummary: (first, last) => `from ${first} to ${last}`,
    listTitle: (count) => (count === 1 ? '1 activity' : `${count} activities`),
    compareHint: 'Tick two or more and press Compare.',
    compare: 'Compare',
    pick: 'Select for the comparison',
    practice: 'Practice',
    versus: (name) => `Against ${name}`,
    resultLabels: { won: 'Won', lost: 'Lost', open: 'Unfinished', practice: 'Practice' },
    empty: 'No match saved yet. Export a match from Garmin Connect and save it here.',
    noResults: 'No activity matches these filters.',
    deleted: 'The match was deleted.',
    uploadedMany: (count) => `${count} activities saved.`,
  },

  metrics: {
    pointsWon: 'Points won',
    firstServeIn: 'First serve in',
    firstServeWon: 'Points won on first serve',
    secondServeWon: 'Points won on second serve',
    serviceGamesWon: 'Service games won',
    breakPointsConverted: 'Break points converted',
    breakPointsSaved: 'Break points saved',
    aces: 'Aces',
    winners: 'Winners',
    doubleFaults: 'Double faults',
    errors: 'Errors',
    minutes: 'Duration',
    success: 'Success rate',
    shots: 'Shots',
  },

  compare: {
    title: 'Comparison',
    lead: 'Your numbers in each match, the best of each row in green.',
    back: 'Back to the history',
    metric: 'Statistic',
    best: 'best',
    tooFew: 'Pick at least two and at most six of your activities to compare.',
  },

  match: {
    title: 'Match report',
    back: 'Back to the history',
    opponentLabel: 'Opponent',
    rename: 'Save the name',
    renamed: 'Name saved.',
    noHealth: 'Saved without heart rate and GPS.',
    deleteTitle: 'Delete this match',
    deleteText: 'The match and its report are deleted for good.',
    deleteButton: 'Delete the match',
  },

  account: {
    title: 'Account',
    profileTitle: 'Profile',
    emailLabel: 'Email',
    nameLabel: 'Your name',
    save: 'Save',
    saved: 'Saved.',
    healthTitle: 'Heart rate and GPS',
    healthOn: (date) => `You allowed Tennis Stats to keep them on ${date}.`,
    healthOff: 'Not kept: your matches are saved without heart rate and GPS.',
    grant: 'Allow heart rate and GPS',
    grantNote: 'Only matches you upload from now on keep them. I consent to Tennis Stats keeping the heart rate and the GPS court positions of the matches I upload.',
    withdraw: 'Withdraw the consent',
    withdrawWarning: 'Withdrawing removes heart rate and GPS from every saved match at once. This cannot be undone.',
    granted: 'Heart rate and GPS will be kept from now on.',
    withdrawn: 'Consent withdrawn: heart rate and GPS were removed from all your matches.',
    dataTitle: 'Your data',
    dataText: 'Download everything Tennis Stats keeps about you, in one JSON file.',
    export: 'Download my data',
    signOutTitle: 'Session',
    signOut: 'Sign out',
    deleteTitle: 'Delete the account',
    deleteText: 'Your account and every saved match are deleted for good. Backups forget them within 32 days.',
    deleteConfirm: 'I understand that all my matches will be deleted.',
    deleteButton: 'Delete my account',
    goodbyeTitle: 'Account deleted',
    goodbyeText: 'Your account and all its matches were deleted. Thank you for playing.',
  },

  consent: {
    title: 'Ad preferences',
    banner: 'Tennis Stats is free and shows a few ads to pay for itself. Ads load only if you accept them.',
    accept: 'Accept ads',
    decline: 'Decline',
    text: [
      'If you accept, Google AdSense shows one ad below the report and one below the history, never inside the report. Google may use cookies to show and measure the ads.',
      'If you decline, no ad and no ad cookie is ever loaded. Everything else works the same. You can change your choice here at any time.',
    ],
    current: { granted: 'Your choice: ads accepted.', denied: 'Your choice: ads declined.', none: 'You have not chosen yet, so no ad is shown.' },
  },
  ads: { label: 'Advertisement' },

  legal: {
    privacyTitle: 'Privacy policy',
    termsTitle: 'Terms of use',
    updated: (date) => `In force since ${date}.`,
    privacy,
    terms,
  },

  errorPages: {
    home: 'Go to the start',
    titles: { 400: 'Something is missing', 403: 'Not allowed', 404: 'Page not found', 413: 'Too big', 422: 'Not saved', 429: 'Too many tries', 500: 'Something went wrong' },
  },
  errors: {
    badEmail: 'Type a valid email address.',
    badName: 'Type a name with up to 40 letters.',
    mustAcceptTerms: 'To use Tennis Stats you need to accept the terms of use and the privacy policy.',
    noFiles: 'Choose at least one .fit or .zip file.',
    tooManyFiles: 'Send at most 10 files at once.',
    fileTooLarge: ({ file }) => `${file} is bigger than 5 MB, which no activity of the watch is.`,
    notFitOrZip: ({ file }) => `${file} is not a .fit file nor a .zip file of Garmin Connect, so it cannot be saved.`,
    tooMany: 'Too many tries in a short time. Wait a few minutes and try again.',
    tooLarge: 'What you sent is too big.',
    forbidden: 'This form expired or came from another site. Go back, reload the page and try again.',
    notFound: 'This page does not exist, or it is not yours.',
    badRequest: 'The request could not be read.',
    unexpected: 'Something went wrong on our side. Try again in a moment.',
    signedOut: 'Sign in to see this page.',
  },
};
