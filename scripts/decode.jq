# Normalize Chat Completions messages to one frame per field.
def clean: if type=="string" then gsub("[[:cntrl:]]";" ") else "" end;
.choices[0] as $c | $c.message as $m |
($m.tool_calls // []) as $calls |
if ($m|type)!="object" or ($calls|type)!="array" or ($calls|length)>32
   or (($m.content // "")|type)!="string"
   or any($calls[]; (.id|type)!="string" or (.function.name|type)!="string"
         or (.function.arguments|type)!="string")
then error("Invalid assistant message") else
  ($c.finish_reason|clean),
  (($m | {role:"assistant",content} + (if ($calls|length)>0 then {tool_calls:$calls} else {} end))|tojson),
  (($m.content // "" | if test("^\\s*$") then "" else . end)|tojson),
  ($calls|length),
  ($calls[] | (.id|tojson), (.function.name|clean),
    (try (.function.arguments|fromjson|.input|clean) catch ""))
end
