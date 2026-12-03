import OpenAI from 'openai';

export class ChatConfigurationError extends Error {}

// Never return upstream messages: providers may echo credentials or request data.
export function describeChatError(error: unknown): { status: number; message: string } {
  if (error instanceof ChatConfigurationError) {
    return { status: 503, message: error.message };
  }
  if (error instanceof OpenAI.APIConnectionTimeoutError) {
    return { status: 504, message: 'ASU RC did not respond within 35 seconds. Please try again.' };
  }
  if (error instanceof OpenAI.APIConnectionError) {
    return { status: 502, message: 'The server could not connect to ASU RC. Check OPENAI_BASE_URL and try again.' };
  }
  if (error instanceof OpenAI.APIError) {
    const messages: Record<number, string> = {
      400: 'ASU RC rejected the chat request. Check that RC_LLM_MODEL supports function calling.',
      401: 'ASU RC rejected the API key. Check OPENAI_API_KEY in the deployment settings.',
      403: 'ASU RC denied access. Check the API key permissions and allowed networks.',
      404: 'ASU RC could not find the requested resource. Check OPENAI_BASE_URL and RC_LLM_MODEL.',
      422: 'ASU RC could not process the chat request. Check that RC_LLM_MODEL supports function calling.',
      429: 'ASU RC is limiting requests. Please wait and try again.',
    };
    return {
      status: error.status === 429 ? 503 : 502,
      message: messages[error.status ?? 0] || 'ASU RC could not complete the chat request. Please try again.',
    };
  }
  return { status: 500, message: 'The server could not complete the request.' };
}
