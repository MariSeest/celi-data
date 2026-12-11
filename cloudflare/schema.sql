-- Eventi sospetti visti dal guardiano di celiapp.it (conservati 30 giorni)
create table if not exists eventi (
  id integer primary key autoincrement,
  ts integer not null,          -- millisecondi
  ip text not null,
  paese text,
  asn text,                     -- operatore della connessione (es. un hosting)
  metodo text,
  percorso text,
  ua text,
  motivo text not null
);
create index if not exists eventi_ip_ts on eventi (ip, ts);
create index if not exists eventi_ts on eventi (ts);
