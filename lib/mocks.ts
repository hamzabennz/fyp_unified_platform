export const mocks = {
  planner: {
    generateQuestions: {
      resource_tasks: {
        "web search": [
          { id: "1", text: "Search for suspect's background (Reason: Gather initial profile)" },
          { id: "2", text: "Identify recent business transactions (Reason: Financial link)" }
        ],
        "public records": [
          { id: "3", text: "Check property ownership in area (Reason: Asset verification)" }
        ]
      }
    },
    sessionSave: {
      session: { session_id: "mock-session", message: "Session saved successfully (MOCK)" }
    }
  },
  odr: {
    runStart: { thread_id: "mock-thread", run_id: "mock-run-id" },
    runStatus: { status: "completed" },
    runStream: 'event: metadata\ndata: {"run_id":"mock-run-id"}\n\nevent: data\ndata: {"status":"running"}\n\nevent: data\ndata: {"status":"success","result":{"findings":["Mock finding 1: Subject found in DB", "Mock finding 2: Property located"]}}\n\nevent: end\ndata: {}\n\n'
  },
  events: {
    createJob: { job_id: "mock-job-id", status: "queued" },
    getJob: {
      job_id: "mock-job-id",
      status: "completed",
      current_step: "done",
      step_index: 4,
      total_steps: 4,
      progress_percent: 100,
      message: "Job complete",
      cancel_requested: false,
      review_required: false,
      review_submitted: true,
      input_files: ["mock_file.pdf"],
      artifacts: [
        { name: "Mindmap", path: "mindmap.html", exists: true }
      ],
      steps: [
        { key: "extract", label: "Extract", order: 1, status: "completed" }
      ],
      review_events: [
        {
          id: 1,
          type: "Communication",
          justification: "Mock justification",
          snippet: "Mock snippet",
          confidence_score: "High",
          date_time: "2024-01-01",
          location: "Unknown",
          parties: ["Alice", "Bob"],
          narrative: "They talked",
          type_specific_fields: {},
          source_file: "mock_file.pdf",
          selected: true
        }
      ]
    }
  },
  rag: {
    query: {
      answer: "This is a mock answer based on the uploaded documents.",
      sources: ["doc1.pdf", "doc2.txt"]
    }
  }
};
