# Reflection Tree Graph

Preview this file in VS Code (Right click -> Open Preview) to see the graph.

```mermaid
graph TD
    start(["**start**<br/>_start_<br/>Welcome to the reflection exercise."])
    start --> q1
    q1{"**q1**<br/>_question_<br/>How did you feel about the situation?"}
    q1 --> d1
    d1{{"**d1**<br/>_decision_<br/>d1"}}
    d1 -- "answer=Tough|Frustrating" --> ref_low
    d1 -- "answer=Good" --> ref_high
    ref_low["**ref_low**<br/>_reflection_<br/>It sounds like a challenging situation."]
    ref_low --> summary_node
    ref_high["**ref_high**<br/>_reflection_<br/>It's great that you felt good about it."]
    ref_high --> summary_node
    summary_node["**summary_node**<br/>_summary_<br/>Reflection complete. Your main focus was..."]
    summary_node --> end
    end(["**end**<br/>_end_<br/>Thank you for participating."])

```
