import type { CategoryDef } from '../model/categories'

// The same small drawings turn up on receipts, in the picker and at the ends of the ink bars.
export const categoryDrawings = {
  groceries: (
    <>
      <path fill="var(--lemon)" d="m6.3 14-2-9A2.8 2.8 0 0 1 9.5 4l3.9 9" />
      <path stroke="var(--ochre)" strokeWidth="1.5" d="m5.4 6 1.8-1.6m-.7 4.4 1.9-1.9" />
      <path
        fill="var(--mint)"
        d="M14.4 12.7c.9-1.5-2.8-6.5 0-7.5 1.2-.5 2 .3 2.2 1.2 1.8-5.3 7.1-1 3.4 1.8 3 .3 2.2 4.1-2.1 4.6Z"
      />
      <path fill="#ffe5ae" d="M2.8 9.1q8.8 1.7 18.1.3l-1.7 12.4Q12 21.3 5.3 22Z" />
      <path d="M8.8 12.9c.4 5.1 6.7 5.2 6.7-.1" strokeWidth="1.65" />
      <path className="icon-hatch" stroke="var(--ochre)" d="m7.1 18.8.8-1.7m1 2.8.8-1.6m1.5 1.1.3-.7" />
    </>
  ),
  coffee: (
    <>
      <path d="M16.6 9c6.7-4.1 7.5 6.1-.6 5.7M2.3 21.3q10.1 1 17.9-.5" />
      <path fill="var(--peach)" d="M2.1 8.6q6.7.7 15.3-.7c0 7.2-2.2 10.1-6.9 10.5C5.7 18.7 3 16.3 2.1 8.6Z" />
      <path className="icon-hatch" stroke="var(--berry)" d="m9.5 16.1 1.8-3.1m.2 3.1q1.7-2.3 2.7-5" />
      <path strokeWidth="1.6" d="m6.9 6c1.6-1.7-1.5-2.4.5-4.1m4.5 3.3c1.1-1-.8-2.3.6-3.5" />
    </>
  ),
  car: (
    <>
      <path fill="white" d="M4.6 13 8 6q.7-1.6 2.4-1.8l3.2-.1q1.5-.1 2.5 2l2.4 5.1Z" />
      <path d="M12.5 4.4 12.1 11" />
      <path fill="var(--sky)" d="M1.9 16.7Q.3 13 3.5 11.6l14-1.1c4.4-.2 5.7 1.4 4.5 6.2L2 17.8Z" />
      <path
        fill="#fffdf5"
        d="M8.7 17.3c.3 4.4-5.4 3.9-5 .3.1-3.7 5.1-3.9 5-.3Zm11.4-.3c-.1 3.7-5.3 4-5.1 0 .1-4 5.2-3.6 5.1 0Z"
      />
      <path className="icon-hatch" stroke="var(--sea)" d="M10.1 15.4 11.6 13m1.1 2.2 1.6-2.6" />
    </>
  ),
  house: (
    <>
      <path fill="#fffefa" d="M4.3 11.2Q8.3 9.4 12 4l8 6.4-.3 10.8-14.9.4Z" />
      <path d="m16 6.6.1-3.7 3.3-.2.5 7.4" />
      <path fill="var(--peach)" d="M1.3 11.1Q7.3 6.7 11 2.3q5.2 3.3 11.6 8.3l-1.8 2.3-9.2-6.5-8.8 7.8Z" />
      <path d="m10.5 21.1-.2-7.2 5.1-.2.4 7.2" fill="var(--sky)" />
      <path className="icon-hatch" stroke="var(--berry)" d="m6.6 16.2.9-1.7m-.9 4.2 1.8-3" />
    </>
  ),
  health: (
    <>
      <path
        fill="#fff"
        d="M2 9.2q.1-2.8 2.9-3.1l14.4-.4q2.7 0 2.7 3.3l-.2 8.2q-.2 3.3-3.4 3.3l-13.2.4Q2 20.8 2 17.4Z"
      />
      <path d="M7.9 5.5V4q.1-1.6 1.3-1.7l5-.2q1.5 0 1.7 1.7v1.7" />
      <path d="m11.9 9.6.2 7.4m-3.7-3.5 7.4-.5" stroke="var(--berry)" strokeWidth="3.3" />
      <path className="icon-hatch" stroke="var(--sea)" d="m16.1 18.2 1.5-2.6m.4 2.7 1.8-3.1" />
    </>
  ),
  film: (
    <>
      <path fill="var(--sky)" d="m2.8 8.9 18.5-.5-.1 12.2q-9 .7-17.8.2Z" />
      <path fill="var(--lemon)" d="M1.6 5.3q6.2-.8 17.7-4l1.2 3.2L2.7 9Z" />
      <path d="M6 4.6 8 7m3-3.5 1.8 2.3m2.9-3.5 1.9 2.2" />
      <path fill="#fff" d="m10.5 11.5 5.2 3.3-5.4 3.1Z" strokeWidth="1.6" />
      <path className="icon-hatch" stroke="var(--sea)" d="m5.1 15 1.5-2.8m-.9 6.2 2-4" />
    </>
  ),
  shirt: (
    <>
      <path
        fill="var(--peach)"
        d="m8 2.8 7.7.1q2.5 1 6.9 5l-3.1 4.2-2.2-1.6.1 10.1q-5.3.8-11.2.3L6 10.5 3.8 12 1.4 7.2Z"
      />
      <path d="M8 3.4q3.7 7.2 7.7-.1" fill="#fff" />
      <path d="M8.2 17.8q2.6.5 7.3 0" stroke="#fff" strokeWidth="1.7" />
      <path className="icon-hatch" stroke="var(--berry)" d="m8.1 12.5 1.5-2.7M8.4 16q.7-1.7 2.9-5" />
    </>
  ),
  phone: (
    <>
      <path
        fill="var(--sky)"
        d="M5.2 5.2Q5 3 6.9 2.7L15 2q2.5-.2 2.7 2.2l1.2 15.4q-.1 2.1-2.2 2.2l-8 .3q-2.7.2-2.8-2.4Z"
      />
      <path d="M9 5.7l4.6-.4M11 18.4l2.2-.1" />
      <path className="icon-hatch" stroke="var(--sea)" d="m8.1 11.6 1.6-2.8m-1 6.8 3.7-6.7" />
      <path stroke="var(--berry)" d="m20.6 6.1 1.8-2.5m-1 5.3 1.6-.3" />
    </>
  ),
  book: (
    <>
      <path
        fill="#fffefa"
        d="M1.7 4.5q6.6-1.2 10.2 2.3 4.4-3.7 10.2-2.9l.1 15.6q-5.7-1-10.2 2-3.7-2.7-9.9-2.3Z"
      />
      <path d="M11.9 6.8 12 21" />
      <path fill="var(--peach)" strokeWidth="1.39" d="m15.2 5.1.1 8.2 2.2-2.2 1.6 1.4.2-8.6Z" />
      <path stroke="var(--sea)" strokeWidth="1.42" d="m4.7 8.8 4 1.3m-4.1 2 3.5.8" />
      <path className="icon-hatch" stroke="var(--sea)" d="m14.1 17.4 1.4-2.6m1 2.1 1.2-2" />
    </>
  ),
  ball: (
    <>
      <path fill="#ffd89a" d="M22 11.7c.5 12.7-19.8 14.8-20 1C1.7-.8 21-1.8 22 11.7Z" />
      <path
        d="M3.3 16.9Q9.8 10.7 21 7M7.3 3.2q6.8 6.7 9.5 17.3M3.5 7.5q7.3-1 8.5 3.8M21 15.8q-8 .5-8.7-4.5"
        strokeWidth="1.55"
      />
      <path className="icon-hatch" stroke="var(--ochre)" d="m6.8 17.9 1.5-3m.6 4.4L11 15m.2 4.5 1.2-2.5" />
    </>
  ),
  gift: (
    <>
      <path fill="var(--lemon)" d="M4.6 10.7 19 10l.5 10.5Q12 21.7 4.2 21Z" />
      <path fill="var(--peach)" d="m2.5 8.2 19.1-.6.1 4.3-19.3.3Zm8.1 4.2h3.1l.5 8.4-3.7.2Z" />
      <path fill="var(--peach)" d="M11.7 7.7C-2 7.9 6.4-5.1 11.7 7.7 16.2-5.5 24.7 7 11.7 7.7Z" />
      <path className="icon-hatch" stroke="var(--ochre)" d="m5.9 17.2 1.6-3m-.8 5L9 15" />
    </>
  ),
  home: (
    <>
      <path fill="var(--sky)" d="M7.2 5.4 14 5q-.5 3.2 3.1 4.8 2 .7 2.2 3.7l.3 7.8-15.5.2V11q0-2 3.3-3.5Z" />
      <path fill="var(--peach)" d="m6.7 2.3 7.7-.1.4 3.7-8.1.3Z" />
      <path d="m4.1 12 11 .2-.2 6.2-10.7.2" fill="#fff" />
      <path className="icon-hatch" stroke="var(--sea)" d="m7 16.7 1.6-2.9m1.4 3.1 1.9-3" />
      <path fill="#fff" stroke="var(--sea)" d="M21.7 6.2c0 3-4 3-4 0s4-2.6 4 0Z" strokeWidth="1.4" />
    </>
  ),
  box: (
    <>
      <path fill="#ffe1a3" d="M2.4 6.9 12 2.4l9.5 4.2-.5 10.9-9.3 4.4-9.1-4.5Z" />
      <path d="m2.4 6.9 9.6 4.5 9.5-4.8M12 11.4l-.3 10.5" />
      <path stroke="var(--ochre)" strokeWidth="2.15" d="m7.1 5.7 9.3 4-.1 3.3" />
      <path className="icon-hatch" stroke="var(--ochre)" d="m4.9 13.9 1.5-2.7m-1 5.4L8 12.1m.2 5.4 1.5-2.8" />
    </>
  ),
  salary: (
    <>
      <path fill="var(--mint)" d="m2 6.8 19.3-1.6.7 12.2-19.2 1.5Z" />
      <path fill="#fff" d="M15.4 11.6c.4 5.3-7 5.8-7 .4s6.5-5.3 7-.4Z" strokeWidth="1.61" />
      <path d="m3.3 21.3 17.4-1.5" stroke="var(--leaf)" strokeWidth="1.9" />
      <path
        className="icon-hatch"
        stroke="var(--leaf)"
        d="m4.2 12.4 1.9-3.7m-1.9 7 2.9-5.4M17.3 15l2.4-4.5"
      />
    </>
  ),
  freelance: (
    <>
      <path fill="var(--sky)" d="M4.6 5q6.7-.7 14.5-.8L20 16l-14.9.4Z" />
      <path d="m5.1 16.4-3 3.6q11 .4 20.1-.6L20 16Z" fill="#fff" />
      <path
        d="M14.7 10.1 12 13 9.2 9.9C7.6 7.3 11 6.8 12 8.6c.6-2 4.7-1.3 2.7 1.5Z"
        fill="var(--berry)"
        stroke="none"
      />
      <path className="icon-hatch" stroke="var(--sea)" d="m14.9 13.8 1.9-3.4m.6 3.3.8-1.6" />
    </>
  ),
  tools: (
    <>
      <path
        fill="var(--sky)"
        d="M8.6 12.7C6.5 5.4 11.5.8 17.2 2.6l-4.1 4.1 4.1 3.8 4.3-4.4c1.8 6.9-4.3 10.7-9.2 9.4L6.5 22q-5.1.3-4.1-4Z"
      />
      <path d="M5.5 18.8h.2" strokeWidth="1.9" />
      <path className="icon-hatch" stroke="var(--sea)" d="m10.5 10 1.2-2.2m-1.1 5.8 2.3-4.3m0 4.8 1.8-3.4" />
    </>
  ),
  transfer: (
    <>
      <path fill="var(--sky)" d="M1.9 6.8q9.6.3 19.8-.6l.1 13.9-19.6.7Z" />
      <path d="M2.5 7.6q4 3.6 9.4 6.9L21.6 7M3.3 19.5l4.8-5.9m8.2-.5 4.9 6.3" strokeWidth="1.55" />
      <path
        fill="var(--peach)"
        strokeWidth="1.65"
        d="M12 14.8C-.1 6.1 8.7.5 11.8 5.9 15.4.1 24.7 6.6 12 14.8Z"
      />
      <path className="icon-hatch" stroke="var(--berry)" d="m11.8 11.3 1.9-3.7m.7 2.8 1.4-2.9" />
    </>
  ),
  investment: (
    <>
      <path
        fill="var(--mint)"
        d="m2.8 21-.3-6 4.6-.4.2 6.3Zm6.8-.1L9.2 11l4.4-.2.5 10Zm7-.1-.4-13.2 4.5-.3.7 13.4Z"
      />
      <path d="M2.2 10.7q6.5-6.1 11-7.6l-1.4 4.8M7.8 2.8l5.4.3" stroke="var(--leaf)" strokeWidth="2.2" />
      <path className="icon-hatch" stroke="var(--leaf)" d="m18.1 13 .9-2.1m-1.1 6.9 1.6-3.8" />
    </>
  ),
  coin: (
    <>
      <path fill="var(--lemon)" d="M21.5 10.3C23.9 22.8 4.4 26.4 2.2 14-.2-.3 19.3-2.3 21.5 10.3Z" />
      <path d="m11.7 6.6.9 10.7m-5.7-4.8q4.7-.9 10.2-.8" strokeWidth="2.7" />
      <path className="icon-hatch" stroke="var(--ochre)" d="m15.4 18.4 2.7-5.1m-.5 4.5 1.5-2.8" />
    </>
  ),
} satisfies Record<CategoryDef['symbol'], React.JSX.Element>
