{choices:[{
  finish_reason: (if .stop_reason=="max_tokens" then "length"
    elif .stop_reason=="tool_use" then "tool_calls"
    elif .stop_reason=="end_turn" then "stop" else "error" end),
  message: {
    content: ([.content[]|select(.type=="text")|.text]|join("\n")),
    tool_calls: [.content[]|select(.type=="tool_use")|
      {type:"function", id, function:{name,arguments:(.input|tojson)}}]
  }
}]}
