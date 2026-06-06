import { Request, Response, NextFunction } from 'express';
import { validateApiKey, checkRateLimit, checkMonthlyQuota, logUsage, ApiKey } from '../services/apikeys';

declare global {
  namespace Express {
    interface Request {
      apiKey?: ApiKey;
      apiStartTime?: number;
    }
  }
}

export function apiKeyAuth(req: Request, res: Response, next: NextFunction): void {
  const rawKey = req.headers['x-api-key'] as string | undefined;

  if (!rawKey) {
    res.status(401).json({
      error: 'unauthorized',
      message: 'Missing x-api-key header. Get your API key at https://vectraflow.dev/keys',
    });
    return;
  }

  const apiKey = validateApiKey(rawKey);
  if (!apiKey) {
    res.status(401).json({
      error: 'unauthorized',
      message: 'Invalid API key',
    });
    return;
  }

  if (!checkRateLimit(apiKey.id, apiKey.rateLimitPerMinute)) {
    res.status(429).json({
      error: 'rate_limit_exceeded',
      message: `Rate limit: ${apiKey.rateLimitPerMinute} requests/minute. Upgrade your plan for higher limits.`,
      limit: apiKey.rateLimitPerMinute,
    });
    return;
  }

  if (!checkMonthlyQuota(apiKey.id, apiKey.monthlyQuota)) {
    res.status(429).json({
      error: 'quota_exceeded',
      message: `Monthly quota of ${apiKey.monthlyQuota} calls exceeded. Upgrade your plan.`,
      quota: apiKey.monthlyQuota,
    });
    return;
  }

  req.apiKey = apiKey;
  req.apiStartTime = Date.now();

  const originalJson = res.json.bind(res);
  res.json = function (body: any) {
    const responseTimeMs = Date.now() - (req.apiStartTime ?? Date.now());
    logUsage({
      apiKeyId: apiKey.id,
      endpoint: req.path,
      method: req.method,
      statusCode: res.statusCode,
      responseTimeMs,
      tokensUsed: body?._meta?.tokensUsed,
    });
    if (body?._meta) delete body._meta;
    return originalJson(body);
  };

  next();
}
