// app/career/JobCard.tsx
// The current job, first thing on the Career page: its name on a slanted plate,
// what it is about, and what came out of it so far.

import type { Experience } from "@/lib/data";

export default function JobCard({ job }: { job: Experience }) {
  return (
    <section className="job" aria-labelledby="job-role">
      <div className="job-label">CURRENT JOB</div>

      <div className="job-head">
        <h3 id="job-role" className="said is-minor">
          {job.role}
        </h3>
        <div className="job-when">
          <div>{job.period}</div>
          <div>{job.location}</div>
        </div>
      </div>

      <div className="job-where">
        {job.company}, {job.type.charAt(0).toLowerCase() + job.type.slice(1)}
      </div>
      <p>{job.description}</p>

      {job.results && (
        <dl className="job-results">
          {job.results.map((result) => (
            <div key={result.title}>
              <dt>{result.title}</dt>
              <dd>{result.text}</dd>
            </div>
          ))}
        </dl>
      )}
    </section>
  );
}
