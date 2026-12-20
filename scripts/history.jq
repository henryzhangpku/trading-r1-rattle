.data |= (map(select((.close|type)=="number" and .close>0))|sort_by(.date)|.[-63:]|map({date,close})) |
({instrument,price_basis,coverage,data}|tojson),
([.data[].close]|join(" "))
