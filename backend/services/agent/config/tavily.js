import { TavilySearch } from "@langchain/tavily";

let _searchTool = null

export const getSearchTool = () => {
    if (!_searchTool) {
        _searchTool = new TavilySearch({
            maxResults: 5,
            topic: "general",
            includeImages: true,
            apiKey: process.env.TAVILY_API_KEY
        })
    }
    return _searchTool
}

// Keep backward compat export
export const searchTool = new Proxy({}, {
    get: (_, prop) => {
        return getSearchTool()[prop]
    }
})
