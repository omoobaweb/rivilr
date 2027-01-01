import test from "node:test";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";

const databaseUrl = process.env.RIVILR_TEST_DATABASE_URL;

test("Neon rejects cross-tenant writes and inactive membership cannot read projects", {
  skip: !databaseUrl ? "Set RIVILR_TEST_DATABASE_URL to a disposable database with migrations 001–009 applied." : false
}, async () => {
  const { neon } = await import("@neondatabase/serverless");
  const sql = neon(databaseUrl);
  const suffix = randomUUID();
  const userA = `tenant-test-a-${suffix}`;
  const userB = `tenant-test-b-${suffix}`;
  let organisationA;
  let organisationB;

  async function expectForeignKeyRejection(label, operation) {
    let caught;
    try {
      await operation();
    } catch (error) {
      caught = error;
    }
    assert.ok(caught, `${label} unexpectedly accepted a cross-tenant relationship`);
    assert.equal(caught.code, "23503", `${label} should be rejected by a foreign-key constraint`);
  }

  try {
    await sql`INSERT INTO users (id, email, full_name) VALUES
      (${userA}, ${userA + "@example.invalid"}, 'Tenant Test A'),
      (${userB}, ${userB + "@example.invalid"}, 'Tenant Test B')`;

    const orgA = await sql`INSERT INTO organisations (name, slug, created_by)
      VALUES ('Tenant Test A', ${"tenant-test-a-" + suffix}, ${userA}) RETURNING id`;
    const orgB = await sql`INSERT INTO organisations (name, slug, created_by)
      VALUES ('Tenant Test B', ${"tenant-test-b-" + suffix}, ${userB}) RETURNING id`;
    organisationA = orgA[0].id;
    organisationB = orgB[0].id;

    const projectAResult = await sql`INSERT INTO projects (organisation_id, name, created_by)
      VALUES (${organisationA}, 'Tenant Project A', ${userA}) RETURNING id`;
    const projectBResult = await sql`INSERT INTO projects (organisation_id, name, created_by)
      VALUES (${organisationB}, 'Tenant Project B', ${userB}) RETURNING id`;
    const projectA = projectAResult[0].id;
    const projectB = projectBResult[0].id;

    await sql`INSERT INTO org_memberships (organisation_id, user_id, role, status)
      VALUES (${organisationA}, ${userA}, 'owner', 'active'),
             (${organisationB}, ${userA}, 'member', 'suspended'),
             (${organisationB}, ${userB}, 'owner', 'active')`;

    const crossTenantRead = await sql`SELECT p.id FROM projects p
      JOIN org_memberships m ON m.organisation_id = p.organisation_id
      WHERE p.id = ${projectB} AND m.user_id = ${userA} AND m.status = 'active'`;
    assert.equal(crossTenantRead.length, 0, "a suspended member must not read the other organisation's project");

    await expectForeignKeyRejection("dataset organisation/project binding", () =>
      sql`INSERT INTO datasets (
        organisation_id, project_id, name, source_filename, source_mime_type,
        source_size_bytes, source_sha256, source_file, created_by
      ) VALUES (
        ${organisationA}, ${projectB}, 'Invalid cross-tenant dataset', 'test.csv',
        'text/csv', 1, ${"a".repeat(64)}, decode('61', 'hex'), ${userA}
      )`
    );

    await expectForeignKeyRejection("survey organisation/project binding", () =>
      sql`INSERT INTO surveys (organisation_id, project_id, title, created_by)
        VALUES (${organisationA}, ${projectB}, 'Invalid survey', ${userA})`
    );

    const datasetResult = await sql`INSERT INTO datasets (
      organisation_id, project_id, name, source_filename, source_mime_type,
      source_size_bytes, source_sha256, source_file, created_by
    ) VALUES (
      ${organisationA}, ${projectA}, 'Valid tenant dataset', 'test.csv',
      'text/csv', 1, ${"b".repeat(64)}, decode('61', 'hex'), ${userA}
    ) RETURNING id`;
    const datasetId = datasetResult[0].id;
    const versionResult = await sql`INSERT INTO dataset_versions (
      dataset_id, version_number, row_count, column_count, schema, profile, created_by
    ) VALUES (
      ${datasetId}, 1, 1, 1, '{}'::jsonb, '{}'::jsonb, ${userA}
    ) RETURNING id`;
    const versionId = versionResult[0].id;

    await expectForeignKeyRejection("analysis run tenant/dataset binding", () =>
      sql`INSERT INTO analysis_runs (
        organisation_id, project_id, dataset_id, dataset_version_id, created_by,
        method, parameters, result, sample_size, engine_version
      ) VALUES (
        ${organisationB}, ${projectB}, ${datasetId}, ${versionId}, ${userB},
        'descriptive', '{}'::jsonb, '{}'::jsonb, 1, 'tenant-test'
      )`
    );

    const surveyResult = await sql`INSERT INTO surveys (
      organisation_id, project_id, title, created_by
    ) VALUES (${organisationA}, ${projectA}, 'Valid survey', ${userA}) RETURNING id`;
    const surveyId = surveyResult[0].id;
    const surveyVersionResult = await sql`INSERT INTO survey_versions (
      survey_id, version_number, questions, created_by
    ) VALUES (${surveyId}, 1, '[]'::jsonb, ${userA}) RETURNING id`;

    await expectForeignKeyRejection("survey response tenant/survey binding", () =>
      sql`INSERT INTO survey_responses (
        organisation_id, project_id, survey_id, survey_version_id, submission_key, answers
      ) VALUES (
        ${organisationB}, ${projectB}, ${surveyId}, ${surveyVersionResult[0].id},
        ${randomUUID()}, '{}'::jsonb
      )`
    );
  } finally {
    if (organisationA && organisationB) {
      await sql`DELETE FROM organisations WHERE id = ANY(${[organisationA, organisationB]}::uuid[])`;
    } else if (organisationA || organisationB) {
      await sql`DELETE FROM organisations WHERE id = ${organisationA ?? organisationB}`;
    }
    await sql`DELETE FROM users WHERE id = ANY(${[userA, userB]}::text[])`;
  }
});
