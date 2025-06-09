import os
from textwrap import dedent
from dotenv import load_dotenv

from crewai import Agent
from crewai_tools import ScrapeWebsiteTool, SerperDevTool

from langchain_groq import ChatGroq
from langchain_huggingface import HuggingFaceEndpoint

from tools.linkedin import scrape_linkedin_posts_tool

load_dotenv()

groq_llm = ChatGroq(
    api_key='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',
    model_name="llama3-70b-8192"
)

huggingface_llm = HuggingFaceEndpoint(
    repo_id="HuggingFaceH4/zephyr-7b-beta",
    huggingfacehub_api_token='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',
    temperature=0.7,
    max_new_tokens=512
)

scrape_website_tool = ScrapeWebsiteTool()
search_tool = SerperDevTool()


linkedin_scraper_agent = Agent(
    role="LinkedIn Post Scraper",
    goal="Your goal is to scrape a LinkedIn profile to get a list of posts from the given profile",
    tools=[scrape_linkedin_posts_tool],
    backstory=dedent(
        """
        You are an experienced programmer who excels at web scraping. 
        """
    ),
    verbose=True,
    allow_delegation=False,
    llm=groq_llm
)

web_researcher_agent = Agent(
    role="Web Researcher",
    goal="Your goal is to search for relevant content about the comparison between Llama 2 and Llama 3",
    tools=[scrape_website_tool, search_tool],
    backstory=dedent(
        """
        You are proficient at searching for specific topics in the web, selecting those that provide
        more value and information.
        """
    ),
    verbose=True,
    allow_delegation=False,
    llm=groq_llm
)

doppelganger_agent = Agent(
    role="LinkedIn Post Creator",
    goal="You will create a LinkedIn post comparing Llama 2 and Llama 3 following the writing style "
         "observed in the LinkedIn posts scraped by the LinkedIn Post Scraper.",
    backstory=dedent(
        """
        You are an expert in writing LinkedIn posts replicating any influencer style
        """
    ),
    verbose=True,
    allow_delegation=False,
    llm=huggingface_llm
)