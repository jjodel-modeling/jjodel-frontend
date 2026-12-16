program goldbach;
var k: 2..15; n: 4..30; p: 2..16; q: 2..28; d: 2..6; r: 0..28;
    prime: boolean; found: boolean; ok: boolean;
begin
  ok := true;
  for k := 2 to 15 do
  begin
    n := 2 * k;
    found := false;
    p := 2;
    repeat
      prime := true;
      d := 2;
      while prime and (d * d <= p) do
      begin
        r := p;
        while r >= d do r := r - d;
        if r = 0 then prime := false;
        d := d + 1;
      end;
      if prime then
      begin
        q := n - p;
        d := 2;
        while prime and (d * d <= q) do
        begin
          r := q;
          while r >= d do r := r - d;
          if r = 0 then prime := false;
          d := d + 1;
        end;
        if prime then found := true;
      end;
      p := p + 1;
    until found or (p + p > n);
    if not found then ok := false;
  end;
end.
