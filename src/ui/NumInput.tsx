import { useState } from 'react';
const parse = (t: string) => {
  const s = t.trim().replace(/[۰-۹٠-٩]/g, d => String(d.charCodeAt(0) & 15)).replace(/[٫،,/]/g, '.');
  return s === '' ? undefined : Number(s);
};
// text input so Persian digits work; invalid text becomes NaN and is rejected on save
export default function NumInput({ value, onChange }: { value?: number; onChange: (v: number | undefined) => void }) {
  const [text, setText] = useState('');
  return <input type="text" inputMode="decimal" dir="ltr" value={Object.is(parse(text), value) ? text : String(value ?? '')}
    onFocus={e => e.target.select()} onChange={e => { setText(e.target.value); onChange(parse(e.target.value)); }} />;
}
