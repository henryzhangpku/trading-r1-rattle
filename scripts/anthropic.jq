# Translate the engine's canonical conversation to Anthropic content blocks.
def blocks:
  if .role=="tool" then
    {role:"user",content:[{type:"tool_result",tool_use_id:.tool_call_id,content:.content}]}
  else
    {role,content:([if (.content // "")!="" then {type:"text",text:.content} else empty end]
      + [.tool_calls[]? | {type:"tool_use",id,name:.function.name,input:(.function.arguments|fromjson)}])}
  end;
{model,max_tokens:8192,system:.messages[0].content,
 messages:(reduce (.messages[1:][]|blocks) as $m
    ([]; if .[-1].role==$m.role then .[-1].content += $m.content else .+[$m] end))}
+ (if .tools then {tools:[.tools[].function|{name,description,input_schema:.parameters}]} else {} end)
