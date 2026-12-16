program divzero;
var a: 0..9; b: 0..3; c: 0..9;
begin
  a := 7;
  b := 2;
  c := a div b;
  b := b - 2;
  c := a mod b;
  c := 1;
end.
