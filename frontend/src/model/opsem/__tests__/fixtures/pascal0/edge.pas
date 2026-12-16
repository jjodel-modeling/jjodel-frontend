program edge;
var i: 0..3; j: 0..3; n: 0..20; m: 0..9; b: boolean;
begin
  n := 0;
  m := 2;
  for i := 1 to m do begin m := 9; for j := 1 to i do n := n + 1; end;
  for i := 3 to 1 do n := 20;
  repeat n := n + 1; until true;
  while false do n := 20;
  b := not (n = 4) or (n >= 4) and (n <> 5);
  begin end;
end.
