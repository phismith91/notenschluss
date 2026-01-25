import React, { useState } from 'react';
import { parseGradeInput } from '../utils';

export default function GradeField({ initial = '' }) {
  const [value, setValue] = useState(initial);
  const [parsed, setParsed] = useState(null);

  const onChange = (e) => {
    const v = e.target.value;
    setValue(v);
    const p = parseGradeInput(v, [{ shortcut: 'k' }]);
    setParsed(p);
  };

  return (
    <div>
      <input placeholder="-" value={value} onChange={onChange} />
      <div data-testid="parsed">{String(parsed)}</div>
    </div>
  );
}
