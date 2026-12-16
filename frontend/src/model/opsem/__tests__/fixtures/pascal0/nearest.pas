program nearest;
var x: 0..9; y: 0..9; a: boolean; b: boolean;
begin
  a := true;
  b := false;
  x := 0;
  y := 0;
  if a then if b then x := 1 else x := 2;
  if b then if a then y := 1 else y := 2;
  if b then x := 3 else if a then y := y + 3 else y := 9
end.
