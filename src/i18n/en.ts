const en = {
  languages: 'Languages',
  links: 'Legal',
  skip: 'Skip to content',
  form: {
    send: 'Send',
    sending: 'Sending…',
    sentTitle: 'Sent',
    sent: 'Thank you.',
    missing: 'Fill in: {list}.',
    address: 'The email address is not complete.',
    empty: 'The form is still empty. One field is enough.',
    limited: 'Too many messages from here. Try again in an hour.',
    failed: 'It was not sent. Try again.',
    choose: 'Choose',
    required: 'Required',
    incomplete: 'Not complete',
  },
  lost: {
    title: 'Lost in space',
    tab: 'No such page: {name}',
    description: 'This page does not exist.',
    text: 'There is no page here. Back to [{name}].',
  },
  error: {
    title: 'Something went wrong',
    text: 'This page could not be shown. Try again in a moment.',
    retry: 'Try again',
  },
  // Only somebody signed in reads these, so they are in English alone.
  draft: {
    text: 'You are looking at drafts, which visitors do not see.',
    leave: 'See the published website',
  },
}

export type Dictionary = typeof en

export default en
