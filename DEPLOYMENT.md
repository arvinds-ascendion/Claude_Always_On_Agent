# Deployment Guide

How to deploy the GitHub PR Cost Analyzer to production.

## Local Development

### Quick Start

```bash
# 1. Install dependencies
npm install

# 2. Configure environment
cp .env.example .env
# Edit .env with your GitHub token and webhook secret

# 3. Run development server
npm run dev
```

Server runs on `http://localhost:3000`

### Testing Webhooks Locally

Using ngrok to expose local server:

```bash
# Install ngrok
# https://ngrok.com/download

# Start ngrok tunnel
ngrok http 3000

# Copy the HTTPS URL (e.g., https://abc123.ngrok.io)
# Use this URL in GitHub webhook configuration

# In another terminal, start the server
npm run dev

# Test with sample webhook
node test-webhook.js
```

## Docker Deployment

### Build Image

```bash
docker build -t pr-cost-analyzer .
```

### Run Container

```bash
docker run \
  -p 3000:3000 \
  -e GITHUB_TOKEN=ghp_xxxxx \
  -e WEBHOOK_SECRET=your_secret \
  pr-cost-analyzer
```

### Using Docker Compose

```bash
# Create .env file
cp .env.example .env
# Edit with your credentials

# Start services
docker-compose up -d

# View logs
docker-compose logs -f

# Stop services
docker-compose down
```

---

## Cloud Deployments

### Heroku

```bash
# 1. Install Heroku CLI
# https://devcenter.heroku.com/articles/heroku-cli

# 2. Login
heroku login

# 3. Create app
heroku create your-pr-analyzer

# 4. Set environment variables
heroku config:set GITHUB_TOKEN=ghp_xxxxx
heroku config:set WEBHOOK_SECRET=your_secret

# 5. Deploy
git push heroku main

# 6. View logs
heroku logs --tail

# 7. Get your webhook URL
heroku apps:info your-pr-analyzer
# Webhook URL: https://your-pr-analyzer.herokuapp.com/webhook
```

### AWS (ECS + Fargate)

```bash
# 1. Create ECR repository
aws ecr create-repository --repository-name pr-cost-analyzer

# 2. Build and push image
aws ecr get-login-password --region us-east-1 | \
  docker login --username AWS --password-stdin 123456789.dkr.ecr.us-east-1.amazonaws.com

docker tag pr-cost-analyzer:latest \
  123456789.dkr.ecr.us-east-1.amazonaws.com/pr-cost-analyzer:latest

docker push 123456789.dkr.ecr.us-east-1.amazonaws.com/pr-cost-analyzer:latest

# 3. Create Fargate task definition
# Create a task-definition.json with:
{
  "family": "pr-cost-analyzer",
  "networkMode": "awsvpc",
  "requiresCompatibilities": ["FARGATE"],
  "cpu": "256",
  "memory": "512",
  "containerDefinitions": [
    {
      "name": "pr-cost-analyzer",
      "image": "123456789.dkr.ecr.us-east-1.amazonaws.com/pr-cost-analyzer:latest",
      "portMappings": [
        {
          "containerPort": 3000,
          "protocol": "tcp"
        }
      ],
      "environment": [
        {
          "name": "GITHUB_TOKEN",
          "value": "ghp_xxxxx"
        },
        {
          "name": "WEBHOOK_SECRET",
          "value": "your_secret"
        }
      ],
      "logConfiguration": {
        "logDriver": "awslogs",
        "options": {
          "awslogs-group": "/ecs/pr-cost-analyzer",
          "awslogs-region": "us-east-1",
          "awslogs-stream-prefix": "ecs"
        }
      }
    }
  ]
}

# 4. Register task definition
aws ecs register-task-definition --cli-input-json file://task-definition.json

# 5. Create ECS service
aws ecs create-service \
  --cluster default \
  --service-name pr-cost-analyzer \
  --task-definition pr-cost-analyzer:1 \
  --desired-count 1 \
  --launch-type FARGATE \
  --network-configuration "awsvpcConfiguration={subnets=[subnet-xxxxx],securityGroups=[sg-xxxxx],assignPublicIp=ENABLED}"
```

### Google Cloud Run

```bash
# 1. Build and push to Container Registry
gcloud builds submit --tag gcr.io/PROJECT_ID/pr-cost-analyzer

# 2. Deploy to Cloud Run
gcloud run deploy pr-cost-analyzer \
  --image gcr.io/PROJECT_ID/pr-cost-analyzer \
  --platform managed \
  --region us-central1 \
  --set-env-vars GITHUB_TOKEN=ghp_xxxxx,WEBHOOK_SECRET=your_secret \
  --allow-unauthenticated

# 3. Get the service URL
gcloud run services describe pr-cost-analyzer --platform managed
# Webhook URL: https://pr-cost-analyzer-xxxxx.run.app/webhook
```

### Railway

```bash
# 1. Link to Railway project
railway link

# 2. Set environment variables
railway variables set GITHUB_TOKEN ghp_xxxxx
railway variables set WEBHOOK_SECRET your_secret

# 3. Deploy
railway deploy

# 4. Get your domain
railway domains
# Webhook URL: https://your-project.railway.app/webhook
```

### Render

```bash
# 1. Push code to GitHub
git push origin main

# 2. Create new Web Service on Render:
#    - Connect GitHub repository
#    - Set Build Command: npm install
#    - Set Start Command: npm start
#    - Add environment variables:
#      - GITHUB_TOKEN=ghp_xxxxx
#      - WEBHOOK_SECRET=your_secret

# 3. Deploy
# Webhook URL: https://your-service-name.onrender.com/webhook
```

---

## Monitoring & Logging

### Application Logging

```javascript
// Logs appear in:
console.log('message'); // stdout
console.error('error'); // stderr

// For production, pipe to:
// - CloudWatch (AWS)
// - Cloud Logging (GCP)
// - Application Insights (Azure)
// - LogRocket, Datadog, or similar
```

### Health Check

```bash
# Test webhook processing
curl -X POST http://localhost:3000/webhook \
  -H "Content-Type: application/json" \
  -H "X-Hub-Signature-256: sha256=test" \
  -d '{"action":"opened"}'

# Should return 401 (invalid signature) or 200 (success)
```

### Performance Monitoring

Add APM (Application Performance Monitoring):

```bash
npm install dd-trace  # Datadog
npm install elastic-apm-node  # Elastic
npm install newrelic  # New Relic
```

```javascript
// At top of server.js
require('dd-trace').init(); // Or other APM
```

---

## Scaling Considerations

### Rate Limiting
- GitHub API: 60 requests/hour (unauthenticated), 5,000/hour (authenticated)
- Add request queuing for high-volume repositories

### Database (Optional)
For tracking cost history:

```bash
npm install mongoose  # Or any database
```

### Message Queue (Optional)
For processing webhooks asynchronously:

```bash
npm install amqplib  # RabbitMQ
npm install bull  # Redis-based queue
```

---

## Security Best Practices

1. **Webhook Secret** — Use strong random string, rotate regularly
2. **GitHub Token** — Use repository-scoped PAT, rotate periodically
3. **HTTPS** — Always use HTTPS for webhook URL
4. **Rate Limiting** — Implement rate limits on webhook endpoint
5. **Input Validation** — Validate all webhook payloads
6. **Least Privilege** — Limit token to only necessary scopes

### Minimal GitHub Token Permissions

Create a PAT with only:
- `repo` (full control) — For reading PR diffs and posting comments

Or, use a GitHub App for more granular permissions:
- `pull_requests: read`
- `issues: write`

---

## Troubleshooting Deployments

### "Webhook not triggering"
1. Verify webhook URL is accessible (test with curl)
2. Check GitHub webhook delivery logs
3. Verify webhook secret matches configuration

### "Signature verification failed"
1. Ensure `WEBHOOK_SECRET` matches GitHub configuration
2. Check that `X-Hub-Signature-256` header is present
3. Verify request body is not modified

### "Out of memory"
1. Increase container memory limit
2. Profile with `npm install clinic`
3. Check for memory leaks with `node --inspect`

### "API rate limit exceeded"
1. Authenticate requests with GitHub token
2. Implement request caching/queueing
3. Monitor GitHub API usage: `curl https://api.github.com/rate_limit`

---

## Maintenance

### Update Dependencies
```bash
npm outdated  # Check for updates
npm update    # Update to latest versions
```

### Backup Configuration
```bash
# Always backup .env file (securely)
# Never commit to Git
# Use environment variable management tools in production
```

### Rollback Procedure
```bash
# If deployment fails:
git revert <commit-hash>
git push
# Redeploy with previous version
```
