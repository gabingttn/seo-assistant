import type Anthropic from "@anthropic-ai/sdk";
import { getOpportunities, getOpportunitiesDeclaration, getPageMetrics, getPageMetricsDeclaration, type MetricsParam, type OpportunitiesParam } from "./seoTools.js";

export const toolsList: Anthropic.Tool[] = [getOpportunitiesDeclaration, getPageMetricsDeclaration];

export const runTool = async(name : string , input : unknown, websiteId : number) => {
    switch (name){
        case 'getOpportunities' :
            return await getOpportunities(websiteId, input as OpportunitiesParam);
        case 'getPageMetrics' : 
            return await getPageMetrics(websiteId, input as MetricsParam);
        default : 
            throw new Error(`${name} as a tool doesn't exist`);
    }
}   