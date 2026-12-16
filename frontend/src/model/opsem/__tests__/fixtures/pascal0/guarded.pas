program guarded;
var n: 0..9; d: 0..3; c: 0..9; ok: boolean;
begin
  n := 6;
  d := 3;
  c := 0;
  while (d <> 0) and (n mod d = 0) do d := d - 1;
  if d <> 0 then c := n div d;
  ok := (d = 0) or (n mod d <> 0);
end.
