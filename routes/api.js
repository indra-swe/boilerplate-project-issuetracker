'use strict';

const crypto = require('crypto');

module.exports = function (app) {
  const projects = {};

  function getProjectIssues(project) {
    if (!projects[project]) {
      projects[project] = [];
    }
    return projects[project];
  }

  app
    .route('/api/issues/:project')

    .get(function (req, res) {
      const project = req.params.project;
      const issues = getProjectIssues(project);
      const filters = req.query;

      const filtered = issues.filter((issue) => {
        for (const [key, val] of Object.entries(filters)) {
          if (val === '' || val === undefined) continue;
          if (key === 'open') {
            const boolVal = val === 'true' ? true : val === 'false' ? false : val;
            if (issue.open !== boolVal) return false;
          } else {
            if (String(issue[key] ?? '') !== String(val)) return false;
          }
        }
        return true;
      });

      return res.json(filtered);
    })

    .post(function (req, res) {
      const project = req.params.project;
      const { issue_title, issue_text, created_by, assigned_to, status_text } = req.body;

      if (!issue_title || !issue_text || !created_by) {
        return res.json({ error: 'required field(s) missing' });
      }

      const now = new Date().toISOString();
      const newIssue = {
        _id: crypto.randomBytes(12).toString('hex'),
        issue_title: String(issue_title),
        issue_text: String(issue_text),
        created_by: String(created_by),
        assigned_to: assigned_to !== undefined ? String(assigned_to) : '',
        status_text: status_text !== undefined ? String(status_text) : '',
        created_on: now,
        updated_on: now,
        open: true,
      };

      getProjectIssues(project).push(newIssue);
      return res.json(newIssue);
    })

    .put(function (req, res) {
      const project = req.params.project;
      const { _id, ...fields } = req.body;

      if (!_id) {
        return res.json({ error: 'missing _id' });
      }

      const allowedFields = ['issue_title', 'issue_text', 'created_by', 'assigned_to', 'status_text', 'open'];
      const updates = {};

      for (const field of allowedFields) {
        if (fields[field] !== undefined && fields[field] !== '') {
          if (field === 'open') {
            updates.open = typeof fields.open === 'boolean' ? fields.open : fields.open === 'true';
          } else {
            updates[field] = String(fields[field]);
          }
        }
      }

      if (Object.keys(updates).length === 0) {
        return res.json({ error: 'no update field(s) sent', _id });
      }

      const issues = getProjectIssues(project);
      const index = issues.findIndex((item) => item._id === _id);

      if (index === -1) {
        return res.json({ error: 'could not update', _id });
      }

      issues[index] = {
        ...issues[index],
        ...updates,
        updated_on: new Date().toISOString(),
      };

      return res.json({ result: 'successfully updated', _id });
    })

    .delete(function (req, res) {
      const project = req.params.project;
      const { _id } = req.body;

      if (!_id) {
        return res.json({ error: 'missing _id' });
      }

      const issues = getProjectIssues(project);
      const index = issues.findIndex((item) => item._id === _id);

      if (index === -1) {
        return res.json({ error: 'could not delete', _id });
      }

      issues.splice(index, 1);
      return res.json({ result: 'successfully deleted', _id });
    });
};