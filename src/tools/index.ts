import type Anthropic from "@anthropic-ai/sdk";
import { getOpportunities, getOpportunitiesDeclaration, type OpportunitiesParam } from "./seoTools.js";

export const toolsList: Anthropic.Tool[] = [getOpportunitiesDeclaration];

export const runTool = async(name : string , input : unknown) => {
    switch (name){
        case 'getOpportunities' :
            return await getOpportunities(input as OpportunitiesParam);
        default : 
            throw new Error(`${name} as a tool doesn't exist`)
    }
}   