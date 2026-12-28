/* Puts the given days into a calendar of their own on a Mac. server.mjs makes a small app of this file, because macOS lets only an app ask
   for the calendars. That way everything is saved at once. If the app cannot be made, osascript runs this file and Calendar is asked
   event by event, which takes about a second for each.
   Each event carries its id, its content and the browser it came from in its URL. What is already there is not added again,
   also when it came from an imported .ics file. Only events with that mark are ever deleted: copies, and what the same browser no longer has. */
/* global Application, ObjC, $ */
const MARK = 'your-year://2027/';
const dayOf = (text, add = 0) => {
  const [y, m, d] = text.split('-').map(Number);
  return new Date(y, m - 1, d + add);
};

const minuteOf = text => {
  const [y, m, d, h, min] = text.split(/\D/).map(Number);
  return new Date(y, m - 1, d, h, min);
};

/* there: [{url, title, from, to, whole}], from and to being the first and the last day. Gives what to add and the places of what to delete. */
function compare(there, { events, browser }) {
  const key = (from, to, title) => [from.toDateString(), to.toDateString(), title].join('|');
  const marked = there.map(e => !!e.url?.startsWith(MARK));
  const byHand = new Set(there.flatMap((e, i) => (marked[i] || !e.whole ? [] : [key(e.from, e.to, e.title)])));
  const all = events.map(e => [
    MARK +
      encodeURIComponent(e.id) +
      '?' +
      encodeURIComponent([e.from, e.to, e.name, e.about, ...(e.start ? [e.start, e.end] : [])].join('|')),
    e,
  ]);
  const known = new Set(all.map(([url]) => url));
  const wanted = new Map(all.filter(([, e]) => e.start || !byHand.has(key(dayOf(e.from), dayOf(e.to), e.name))));
  const old = [];
  there.forEach((e, i) => {
    if (!marked[i]) return;
    const [url, from] = e.url.split('#');
    if (!wanted.delete(url) && (known.has(url) || from === browser)) old.push(i);
  });
  return { add: [...wanted].map(([url, e]) => ({ ...e, url: url + '#' + browser })), old };
}

/* The quick way: the calendar store of macOS itself. */
function viaStore(input) {
  ObjC.import('EventKit');
  const store = $.EKEventStore.alloc.init;
  const status = () => Number($.EKEventStore.authorizationStatusForEntityType(0));
  const FULL = 3,
    before = status();
  if (before !== FULL) {
    let answered = false;
    store.requestFullAccessToEventsWithCompletion(() => {
      answered = true;
    });
    /* The answer does not always come back here, so the permission itself is watched too. */
    const until = Date.now() + 150_000;
    while (!answered && status() === before && Date.now() < until)
      $.NSRunLoop.currentRunLoop.runUntilDate($.NSDate.dateWithTimeIntervalSinceNow(0.1));
    if (status() !== FULL) return { denied: true };
    store.reset;
  }
  const check = (done, error) => {
    if (!done) throw new Error(ObjC.unwrap(error[0]?.localizedDescription) || 'EventKit');
  };
  const date = d => $.NSDate.dateWithTimeIntervalSince1970(d.getTime() / 1000);
  const list = store.calendarsForEntityType(0).js.filter(c => c.allowsContentModifications);
  const find = name => list.find(c => c.title.js === name);
  /* The product had other names before; its calendar is renamed, not made twice. */
  let calendar = find(input.name);
  if (!calendar) {
    calendar = (input.was || []).map(find).find(Boolean);
    if (!calendar) {
      calendar = $.EKCalendar.calendarForEntityTypeEventStore(0, store);
      calendar.source = store.defaultCalendarForNewEvents.source;
    }
    calendar.title = input.name;
    const error = $();
    check(store.saveCalendarCommitError(calendar, true, error), error);
  }
  const predicate = store.predicateForEventsWithStartDateEndDateCalendars(
    date(new Date(2026, 11, 1)),
    date(new Date(2028, 1, 1)),
    $([calendar]),
  );
  const there = ObjC.unwrap(store.eventsMatchingPredicate(predicate)) || [];
  const { add, old } = compare(
    there.map(e => ({
      url: e.URL.isNil() ? '' : e.URL.absoluteString.js,
      title: e.title.js,
      from: e.startDate.js,
      to: e.endDate.js,
      whole: e.allDay,
    })),
    input,
  );
  for (const e of add) {
    const event = $.EKEvent.eventWithEventStore(store);
    event.calendar = calendar;
    event.title = e.name;
    event.notes = e.about;
    event.allDay = !e.start;
    event.startDate = date(e.start ? minuteOf(e.start) : dayOf(e.from));
    event.endDate = date(e.end ? minuteOf(e.end) : dayOf(e.to));
    event.URL = $.NSURL.URLWithString(e.url);
    const error = $();
    check(store.saveEventSpanCommitError(event, 0, false, error), error);
  }
  for (const i of old) {
    const error = $();
    check(store.removeEventSpanCommitError(there[i], 0, false, error), error);
  }
  const error = $();
  check(store.commit(error), error);
  return { added: add.length, removed: old.length };
}

/* The slow way. Every list and every event is a question to Calendar, so only what is needed is asked. */
function viaCalendarApp(input) {
  const { name, was } = input;
  const app = Application('Calendar');
  const names = app.calendars.name();
  const before = names.includes(name) ? null : (was || []).find(n => names.includes(n));
  if (before) app.calendars.whose({ name: before })()[0].name = name;
  else if (!names.includes(name)) app.calendars.push(app.Calendar({ name }));
  const calendar = app.calendars.whose({ name })()[0];
  const urls = calendar.events.url();
  const other = urls.some(url => !url?.startsWith(MARK));
  const [titles, starts, ends, whole] = ['summary', 'startDate', 'endDate', 'alldayEvent'].map(p => (other ? calendar.events[p]() : []));
  /* Calendar gives a whole day's end as its last second. */
  const { add, old } = compare(
    urls.map((url, i) => ({ url, title: titles[i], from: starts[i], to: ends[i] && new Date(ends[i] - 1000), whole: whole[i] })),
    input,
  );
  const ids = old.length ? calendar.events.uid() : [];
  for (const e of add)
    calendar.events.push(
      app.Event({
        summary: e.name,
        description: e.about,
        startDate: e.start ? minuteOf(e.start) : dayOf(e.from),
        endDate: e.end ? minuteOf(e.end) : dayOf(e.to, 1),
        alldayEvent: !e.start,
        url: e.url,
      }),
    );
  for (const i of old) app.delete(calendar.events.byId(ids[i]));
  return { added: add.length, removed: old.length };
}

/* As an app the work comes in a file, and the answer goes into another. */
function run(input) {
  if (input?.[0]) return JSON.stringify(viaCalendarApp(JSON.parse(input[0])));
  const job = $.NSProcessInfo.processInfo.environment.objectForKey('YORYER_JOB').js;
  if (!job) return;
  const UTF8 = 4;
  let answer;
  try {
    answer = viaStore(JSON.parse($.NSString.stringWithContentsOfFileEncodingError(job, UTF8, null).js));
  } catch (error) {
    answer = { error: String(error.message || error) };
  }
  $(JSON.stringify(answer)).writeToFileAtomicallyEncodingError(job + '.out', true, UTF8, null);
}
