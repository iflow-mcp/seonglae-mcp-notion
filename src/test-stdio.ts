#!/usr/bin/env node
/**
 * Test stdio MCP server for testing purposes
 * This is a simplified version that doesn't require Notion integration
 */
import { Server } from '@modelcontextprotocol/sdk/server/index.js'
import { StdioServerTransport } from '@modelcontextprotocol/sdk/server/stdio.js'
import { ListToolsRequestSchema, CallToolRequestSchema } from '@modelcontextprotocol/sdk/types.js'
import { ListResourcesRequestSchema, ReadResourceRequestSchema } from '@modelcontextprotocol/sdk/types.js'
import { ListPromptsRequestSchema, GetPromptRequestSchema } from '@modelcontextprotocol/sdk/types.js'

async function main() {
  const server = new Server(
    {
      name: 'notion-texonom',
      version: '0.2.0',
    },
    {
      capabilities: {
        resources: {},
        tools: {},
        prompts: {},
      },
    },
  )

  // Add a simple test tool
  server.setRequestHandler(ListToolsRequestSchema, async () => ({
    tools: [
      {
        name: 'search_notes',
        description: 'Search for Notion pages using a query string',
        inputSchema: {
          type: 'object',
          properties: {
            query: {
              type: 'string',
              description: 'Query text to filter relevant pages',
            },
          },
          required: ['query'],
        },
      },
    ],
  }))

  server.setRequestHandler(CallToolRequestSchema, async (request) => {
    const { name, arguments: args } = request.params

    if (name === 'search_notes') {
      return {
        content: [
          {
            type: 'text',
            text: JSON.stringify({
              uri: 'note://test-uuid',
              title: 'Test Note',
              content: 'This is a test note for testing purposes.',
            }),
          },
        ],
      }
    }

    throw new Error(`Unknown tool: ${name}`)
  })

  // Add a simple test resource
  server.setRequestHandler(ListResourcesRequestSchema, async () => ({
    resources: [
      {
        uri: 'note://test-uuid',
        name: 'Test Note',
        description: 'A test note',
        mimeType: 'text/markdown',
      },
    ],
  }))

  server.setRequestHandler(ReadResourceRequestSchema, async (request) => {
    const { uri } = request.params
    if (uri === 'note://test-uuid') {
      return {
        contents: [
          {
            uri: 'note://test-uuid',
            mimeType: 'text/markdown',
            text: '# Test Note\n\nThis is a test note for testing purposes.',
          },
        ],
      }
    }
    throw new Error(`Resource not found: ${uri}`)
  })

  // Add a simple test prompt
  server.setRequestHandler(ListPromptsRequestSchema, async () => ({
    prompts: [
      {
        name: 'summarize_note',
        description: 'Summarize a specific note',
        arguments: [
          {
            name: 'uri',
            description: 'URI of the note to summarize',
            required: true,
          },
        ],
      },
    ],
  }))

  server.setRequestHandler(GetPromptRequestSchema, async (request) => {
    const { name, arguments: args } = request.params
    if (name === 'summarize_note') {
      return {
        messages: [
          {
            role: 'user',
            content: {
              type: 'text',
              text: 'Please summarize this note.',
            },
          },
        ],
      }
    }
    throw new Error(`Unknown prompt: ${name}`)
  })

  const transport = new StdioServerTransport()
  await server.connect(transport)
}

main().catch(error => {
  console.error('Server error:', error)
  process.exit(1)
})