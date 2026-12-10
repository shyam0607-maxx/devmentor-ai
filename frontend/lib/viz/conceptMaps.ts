/* Animated concept maps for the 25 full-stack modules. Key: `${techId}-${moduleId}`. */
import { Frame, box, text } from './types';

type ConceptMap = [string, [string, string][]];

const MAPS: Record<string, ConceptMap> = {
  '1-1': ['Setup', [['Install', 'Install MongoDB Community Edition to run a database on your own machine.'], ['Atlas', 'Atlas is the hosted option: a managed cluster in the cloud.'], ['Verify', 'Open mongosh to check that the server is running and answering.'], ['Connect', 'Your app connects with a connection string, through the driver or Mongoose.']]],
  '1-2': ['CRUD', [['Create', 'insertOne and insertMany add documents to a collection.'], ['Read', 'find and findOne return documents that match a filter.'], ['Update', 'updateOne and updateMany change fields with operators such as $set.'], ['Delete', 'deleteOne and deleteMany remove matching documents.']]],
  '1-3': ['Indexes', [['Single', 'A single-field index speeds up queries on one field.'], ['Compound', 'A compound index covers several fields, and their order matters.'], ['TTL', 'A TTL index removes documents after a set time.'], ['Text', 'A text index supports searching words inside strings.']]],
  '1-4': ['Pipeline', [['$match', '$match filters documents first, so later stages do less work.'], ['$group', '$group gathers documents by a key and totals them.'], ['$sort', '$sort orders the grouped results.'], ['$project', '$project chooses and reshapes the fields that come out.']]],
  '1-5': ['Replica set', [['Primary', 'The primary receives all writes.'], ['Secondary', 'Secondaries copy the primary and can take over if it fails.'], ['Arbiter', 'An arbiter votes in elections but holds no data.'], ['Sync', 'Secondaries stay current by replaying the operation log.']]],
  '2-1': ['Express', [['Install', 'Add Express to a Node project with npm install express.'], ['Create app', 'Calling express() creates the application object.'], ['Configure', 'Register settings and middleware before your routes.'], ['Listen', 'app.listen starts the server on a port.']]],
  '2-2': ['Routes', [['GET', 'GET reads a resource without changing it.'], ['POST', 'POST creates a new resource from the request body.'], ['PUT', 'PUT replaces an existing resource.'], ['DELETE', 'DELETE removes a resource.']]],
  '2-3': ['Middleware', [['Logging', 'A logger records each request as it arrives.'], ['Parsing', 'express.json() turns the raw body into an object.'], ['Auth', 'Auth middleware rejects requests without valid credentials.'], ['Validation', 'Validation checks the data before your handler uses it.']]],
  '2-4': ['Errors', [['404', 'A catch-all route answers requests that matched nothing.'], ['500', 'Unexpected failures become a 500 response.'], ['Handler', 'An error handler takes four arguments: err, req, res, next.'], ['Recover', 'Log the cause, reply safely and keep the server running.']]],
  '2-5': ['MVC', [['Routes', 'Routes map each URL to a controller.'], ['Controller', 'The controller handles the request and decides what happens.'], ['Model', 'The model owns the data and its rules.'], ['View', 'The view shapes what is sent back to the client.']]],
  '3-1': ['Runtime', [['V8', 'V8 compiles and runs your JavaScript.'], ['libuv', 'libuv provides file, network and timer work off the main thread.'], ['Event loop', 'The event loop runs callbacks when that work completes.'], ['Non-blocking', 'Because I/O does not block, one thread can serve many requests.']]],
  '3-2': ['Async', [['Callbacks', 'A callback runs when the operation finishes.'], ['Promises', 'A promise represents a result that arrives later.'], ['async / await', 'await lets asynchronous code read from top to bottom.'], ['Errors', 'Catch failures with try / catch or .catch().']]],
  '3-3': ['Files', [['Read', 'fs.readFile loads a file without blocking the loop.'], ['Write', 'fs.writeFile creates or replaces a file.'], ['Stream', 'Streams handle large files one chunk at a time.'], ['Sync', 'The Sync variants block everything, so keep them to startup code.']]],
  '3-4': ['Streams', [['Readable', 'A readable stream produces chunks of data.'], ['Writable', 'A writable stream consumes them.'], ['Transform', 'A transform stream changes data as it passes through.'], ['Duplex', 'A duplex stream reads and writes independently.']]],
  '3-5': ['Performance', [['Profile', 'Measure first to find where the time actually goes.'], ['Optimize', 'Fix the slowest path, usually blocking work or repeated queries.'], ['Cluster', 'The cluster module runs one process per CPU core.'], ['Cache', 'Caching skips work you have already done.']]],
  '4-1': ['JSX', [['Elements', 'JSX describes elements with a familiar markup syntax.'], ['Components', 'A component is a function that returns JSX.'], ['Props', 'Props pass data from a parent into a component.'], ['Children', 'Whatever you nest inside a component arrives as children.']]],
  '4-2': ['Hooks', [['useState', 'useState holds a value that triggers a re-render when it changes.'], ['useEffect', 'useEffect syncs a component with something outside React.'], ['useContext', 'useContext reads shared values without passing props down.'], ['Custom', 'Custom hooks package stateful logic for reuse.']]],
  '4-3': ['Lifecycle', [['Mount', 'The component appears and its effects run.'], ['Update', 'When a dependency changes, the effect runs again.'], ['Cleanup', 'Before re-running, React calls the previous cleanup.'], ['Unmount', 'On removal, cleanup runs one last time.']]],
  '4-4': ['Context', [['Create', 'createContext defines a channel with a default value.'], ['Provider', 'A provider supplies the value to its whole subtree.'], ['useContext', 'Any descendant reads it with useContext.'], ['Updates', 'When the value changes, every consumer re-renders.']]],
  '4-5': ['Optimization', [['memo', 'memo skips re-rendering when props are unchanged.'], ['useMemo', 'useMemo caches an expensive calculation.'], ['useCallback', 'useCallback keeps a function identity stable.'], ['lazy', 'lazy loads a component only when it is needed.']]],
  '5-1': ['Angular', [['CLI', 'The Angular CLI creates and serves the project.'], ['Components', 'A component pairs a class with a template and styles.'], ['Modules', 'Modules or standalone imports declare what a component can use.'], ['Bootstrap', 'The app starts by bootstrapping the root component.']]],
  '5-2': ['Templates', [['Binding', 'Interpolation and property binding push data into the view.'], ['Events', 'Event binding sends user actions back to the class.'], ['Directives', 'Directives and control flow add, repeat or style elements.'], ['Forms', 'Forms collect and validate input.']]],
  '5-3': ['Services', [['Injectable', '@Injectable marks a class Angular can provide.'], ['Injection', 'Components ask for a service and Angular supplies it.'], ['Singleton', 'A root-provided service is shared across the app.'], ['HTTP', 'Services are the usual home for HttpClient calls.']]],
  '5-4': ['Routing', [['Navigate', 'The router swaps views as the URL changes.'], ['Params', 'Route parameters carry values such as an id.'], ['Guards', 'Guards decide whether a route may be opened.'], ['Lazy', 'Lazy routes download their code on first visit.']]],
  '5-5': ['RxJS', [['Observable', 'An observable is a stream of values over time.'], ['Operators', 'Operators such as map and filter transform the stream.'], ['Subscribe', 'Nothing happens until something subscribes.'], ['Subject', 'A subject can both emit values and be subscribed to.']]],
};

const SPOTS: [number, number][] = [[150, 80], [650, 80], [650, 340], [150, 340]]; // clockwise from top left

export function conceptMap(key: string): Frame[] {
  const map = MAPS[key];
  if (!map) return [];
  const [center, branches] = map;
  // `shown` branches are drawn; `active` is the one being explained (-1 for none).
  const frame = (shown: number, active: number, caption: string): Frame => ({
    caption,
    nodes: [
      box('core', 400, 210, center, shown === 0 ? 'active' : 'idle', 190, 84),
      ...branches.slice(0, shown).map(([name], i) => box(`b${i}`, ...SPOTS[i], name, i === active ? 'active' : 'done', 180, 64)),
    ],
    edges: branches.slice(0, shown).map((_, i) => {
      const [x, y] = SPOTS[i];
      const sx = x < 400 ? 305 : 495, sy = y < 210 ? 190 : 230;
      const ex = x < 400 ? x + 90 : x - 90;
      return { id: `e${i}`, d: `M ${sx} ${sy} C ${(sx + ex) / 2} ${sy}, ${(sx + ex) / 2} ${y}, ${ex} ${y}`, tone: i === active ? 'active' : 'done' };
    }),
    texts: active >= 0 ? [text('n', 400, 292, `${active + 1} of ${branches.length}`, 'dim')] : [],
  });
  return [
    frame(0, -1, `${center}: four ideas to hold together.`),
    ...branches.map(([, note], i) => frame(i + 1, i, note)),
    frame(branches.length, -1, `That is the whole map of ${center}. Select a tick to revisit any idea.`),
  ];
}
