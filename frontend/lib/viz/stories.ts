/*
  A second animation for every topic: something travels through a few stations, one step at a time.
  Algorithms get an everyday picture; full-stack modules get the path a real request or value takes.
*/
import { Frame, box, dot, line, text } from './types';

type Story = [traveller: string, steps: [station: string, caption: string][]];

const STORIES: Record<string, Story> = {
  // ---- algorithms: everyday pictures ----
  'big-o': ['you', [['Open page', 'O(1): open a book straight to a page number you already know.'], ['Halve it', 'O(log n): find a word in a dictionary by splitting it in half again and again.'], ['Read all', 'O(n): read every page to find one sentence.'], ['All pairs', 'O(n²): introduce every person in a room to every other person.']]],
  recursion: ['you', [['Big box', 'You are looking for a key inside a box that holds another box.'], ['Smaller box', 'Do exactly the same thing to the smaller box: open it.'], ['Last box', 'A box with no box inside is the base case. Here is the key.'], ['Back out', 'Return the key outward through every box you opened.']]],
  'arrays-basics': ['you', [['Lockers', 'An array is a row of numbered lockers side by side.'], ['Locker 3', 'Know the number? Walk straight to it.'], ['Search', 'Know only what is inside? You must open them one by one.'], ['Squeeze in', 'Adding one in the middle means everyone after it moves along.']]],
  'linked-list-basics': ['you', [['Clue 1', 'A treasure hunt: the first clue is the head of the list.'], ['Clue 2', 'Each clue tells you only where the next one is.'], ['Clue 3', 'You cannot skip ahead; you follow the chain.'], ['Treasure', 'To add a clue, just rewrite one note to point somewhere new.']]],
  stacks: ['plate', [['Wash', 'A clean plate comes off the drying rack.'], ['On top', 'It goes on top of the pile. That is a push.'], ['Waiting', 'Older plates stay underneath, out of reach.'], ['Take top', 'The next person takes the newest plate. That is a pop.']]],
  'binary-trees': ['70?', [['Root', 'A guessing game over a family-tree of numbers. Start at the root, 50.'], ['Go right', '70 is bigger than 50, so ignore the whole left half.'], ['Compare', 'Check the child: it is 70.'], ['Found', 'Each step down threw away about half of what was left.']]],
  queues: ['you', [['Join', 'You arrive and join the back of the ticket line.'], ['Wait', 'People who came first are served first.'], ['Front', 'Everyone ahead has gone; you are at the front.'], ['Served', 'You leave from the front. First in, first out.']]],
  'hash-tables': ['coat', [['Hand in', 'At a cloakroom you hand over your coat with your name.'], ['Hash', 'A rule turns the name into a hook number.'], ['Hook 7', 'The coat hangs there. Two names on one hook is a collision.'], ['Collect', 'Apply the same rule again and go straight to the hook.']]],
  'merge-sort': ['cards', [['One pile', 'You have a messy pile of exam papers to put in order.'], ['Split', 'Cut it in half, and half again, until each pile is one paper.'], ['Merge', 'Combine two piles by always taking the smaller top paper.'], ['Sorted', 'Keep merging until one ordered pile is left.']]],
  'binary-search': ['word', [['Open middle', 'Looking up a word, open the dictionary in the middle.'], ['Which side', 'Alphabetically later? Forget the first half entirely.'], ['Repeat', 'Open the middle of what remains.'], ['Found', 'A thousand pages take only about ten openings.']]],
  'dynamic-programming': ['sum', [['Question', 'What is 1+1+1+1+1? Count it: five.'], ['Write it', 'Write the five down.'], ['One more', 'Add another +1. You do not recount; you add one to five.'], ['Reuse', 'Saving answers to small problems is the whole idea.']]],
  'graphs-intro': ['news', [['You', 'You share some news.'], ['Friends', 'Your direct friends hear it first.'], ['Their friends', 'Then friends of friends: the next ring.'], ['Everyone', 'Spreading ring by ring is breadth-first search.']]],
  'heaps-priority-queues': ['case', [['Arrive', 'Patients arrive at an emergency room.'], ['Triage', 'Each is ranked by urgency, not by arrival time.'], ['Top', 'The most urgent case is always at the top.'], ['Treat', 'Treat it, and the next most urgent rises.']]],
  trie: ['type', [['c', 'You type "c" in a search box.'], ['ca', 'Only words under "ca" remain.'], ['car', 'One more letter narrows it again.'], ['Suggest', 'Everything below this branch is a suggestion.']]],
  'union-find': ['club', [['Alone', 'Every student starts in a club of one.'], ['Befriend', 'Two become friends, so their clubs merge.'], ['Captain', 'Each club has one captain who stands for it.'], ['Same?', 'Same captain means same club.']]],
  backtracking: ['you', [['Fork', 'In a maze, pick a path at a fork.'], ['Explore', 'Follow it as far as it goes.'], ['Dead end', 'A wall. Walk back to the last fork.'], ['Other way', 'Try the next path until one reaches the exit.']]],
  'greedy-algorithms': ['change', [['Owe 87', 'You must give 87 in change with as few coins as you can.'], ['Take 50', 'Grab the largest coin that fits.'], ['Take 20, 10', 'Keep taking the largest that still fits.'], ['5 and 2', 'Done. This works for these coins, though not for every coin set.']]],
  'bit-manipulation': ['bits', [['Switches', 'A byte is a row of eight light switches.'], ['AND', 'AND checks whether a particular switch is on.'], ['OR', 'OR turns a switch on and leaves the rest.'], ['XOR', 'XOR flips a switch to its other state.']]],

  // ---- full stack: how it flows ----
  '1-1': ['query', [['Your app', 'Your code asks for a connection.'], ['Driver', 'The driver reads the connection string.'], ['mongod', 'The database server accepts the connection.'], ['Database', 'You can now read and write collections.']]],
  '1-2': ['doc', [['Create', 'insertOne sends a new document in; MongoDB gives it an _id.'], ['Read', 'find returns the documents that match your filter.'], ['Update', 'updateOne changes only the fields you name.'], ['Delete', 'deleteOne removes the matching document.']]],
  '1-3': ['find', [['Query', 'A query filters on email.'], ['Planner', 'The query planner looks for a useful index.'], ['Index', 'The index is sorted, so it jumps to the match.'], ['Document', 'Only the matching document is read, not the whole collection.']]],
  '1-4': ['docs', [['$match', 'All orders enter; only the paid ones pass.'], ['$group', 'They are totalled per customer.'], ['$sort', 'The totals are ordered, largest first.'], ['$project', 'Only the name and total leave the pipeline.']]],
  '1-5': ['write', [['App', 'Your app sends a write.'], ['Primary', 'The primary applies it and records it in the operation log.'], ['Secondary', 'Secondaries copy the log and apply it.'], ['Failover', 'If the primary dies, a secondary is elected in its place.']]],
  '2-1': ['req', [['Browser', 'A browser requests /hello.'], ['Port 3000', 'Node is listening on the port.'], ['Express', 'Express finds the matching route.'], ['Response', 'Your handler sends the reply back.']]],
  '2-2': ['req', [['Request', 'GET /users/42 arrives.'], ['Router', 'The method and path are compared with your routes.'], ['Handler', '/users/:id matches, and req.params.id is "42".'], ['Reply', 'The handler responds with that user.']]],
  '2-3': ['req', [['Logger', 'The request is logged, then next() passes it on.'], ['Parser', 'The JSON body becomes req.body.'], ['Auth', 'The token is checked. A bad one stops here with 401.'], ['Handler', 'Only now does your route run.']]],
  '2-4': ['error', [['Handler', 'Something throws inside a route.'], ['next(err)', 'Express skips the ordinary middleware.'], ['Catcher', 'The four-argument error handler receives it.'], ['500', 'It logs the cause and sends a safe message.']]],
  '2-5': ['req', [['Route', 'The URL picks a controller.'], ['Controller', 'It reads the request and decides what to do.'], ['Model', 'The model fetches or saves the data.'], ['View', 'The result is shaped and returned.']]],
  '3-1': ['task', [['Your code', 'JavaScript runs on one main thread.'], ['libuv', 'A file read is handed off, so the thread stays free.'], ['Queue', 'When it finishes, its callback is queued.'], ['Event loop', 'The loop runs the callback when the stack is empty.']]],
  '3-2': ['promise', [['Call', 'You call an async function.'], ['Pending', 'It returns a promise straight away.'], ['await', 'Your function pauses; everything else keeps running.'], ['Resolved', 'The value arrives and the function resumes.']]],
  '3-3': ['bytes', [['Disk', 'A file sits on disk.'], ['fs', 'fs.readFile asks the system for it.'], ['Buffer', 'The bytes arrive in memory.'], ['Your code', 'The callback or await receives the contents.']]],
  '3-4': ['chunk', [['Source', 'A large file is read a small chunk at a time.'], ['Transform', 'Each chunk is compressed as it passes.'], ['Destination', 'It is written out immediately.'], ['Repeat', 'Memory stays small however large the file is.']]],
  '3-5': ['req', [['Balancer', 'Requests arrive at one port.'], ['Worker', 'The cluster hands each to one process per core.'], ['Cache', 'A cached answer returns at once.'], ['Database', 'Only a miss goes all the way to the database.']]],
  '4-1': ['props', [['JSX', 'You write markup inside JavaScript.'], ['Element', 'It compiles to plain objects describing the screen.'], ['React', 'React compares them with what is already there.'], ['DOM', 'Only the differences are changed on the page.']]],
  '4-2': ['state', [['Click', 'The user clicks a button.'], ['setState', 'Your handler asks for a new value.'], ['Re-render', 'React calls the component again with that value.'], ['Screen', 'The updated number appears.']]],
  '4-3': ['effect', [['Render', 'The component renders.'], ['Commit', 'React updates the page.'], ['Effect', 'Then your effect connects to the outside world.'], ['Cleanup', 'Before the next run or on removal, it disconnects.']]],
  '4-4': ['theme', [['Provider', 'A provider near the top holds the theme.'], ['Layout', 'Components in between do not need to pass it.'], ['Toolbar', 'Still no props required.'], ['Button', 'useContext reads the value directly.']]],
  '4-5': ['update', [['Change', 'Parent state changes.'], ['Compare', 'memo compares the new props with the old ones.'], ['Skip', 'Same props: the child is not rendered again.'], ['Faster', 'Only the parts that changed do work.']]],
  '5-1': ['app', [['main.ts', 'The application starts here.'], ['Bootstrap', 'The root component is created.'], ['Template', 'Its template names child components.'], ['Screen', 'Angular renders the whole tree.']]],
  '5-2': ['value', [['Class', 'A property lives in the component class.'], ['[binding]', 'Property binding sends it to the view.'], ['(event)', 'The user acts and an event comes back.'], ['Update', 'The class changes and the view follows.']]],
  '5-3': ['data', [['Component', 'A component asks for UserService.'], ['Injector', 'Angular finds or creates the one instance.'], ['Service', 'The service calls the API.'], ['Result', 'The component receives the data to display.']]],
  '5-4': ['URL', [['Link', 'The user opens /orders/7.'], ['Router', 'The router matches the path.'], ['Guard', 'A guard checks that they may enter.'], ['View', 'The component loads and reads the id 7.']]],
  '5-5': ['value', [['Source', 'Keystrokes are emitted over time.'], ['debounce', 'Wait until the typing pauses.'], ['switchMap', 'Search, dropping any older request.'], ['Subscribe', 'The newest results reach the screen.']]],
};

export function story(key: string): Frame[] {
  const found = STORIES[key];
  if (!found) return [];
  const [traveller, steps] = found;
  const X = (i: number) => 115 + i * (570 / (steps.length - 1));
  return steps.map(([, caption], at) => ({
    caption,
    nodes: [
      ...steps.map(([station], i) => box(`s${i}`, X(i), 260, station, i === at ? 'active' : i < at ? 'done' : 'dim', 150, 76)),
      dot('traveller', X(at), 120, traveller, 'compare', Math.max(70, traveller.length * 11 + 24)),
    ],
    edges: [
      ...steps.slice(1).map((_, i) => line(`e${i}`, X(i) + 75, 260, X(i + 1) - 75, 260, i === at - 1 ? 'active' : i < at ? 'done' : 'dim', true)),
      line('drop', X(at), 162, X(at), 218, 'active', true),
    ],
    texts: [text('count', 400, 350, `step ${at + 1} of ${steps.length}`, 'dim')],
  }));
}
