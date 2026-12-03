export const roles = {
  "Data Analyst": [/\b(data|analytics|bi|business intelligence|product analytics) analyst\b|\banalyst[, –-]+ (data|analytics)|\bbusiness intelligence engineer\b/i, "SQL,Excel,Power BI,Tableau,Statistics"],
  "Data Scientist": [/\bdata scien(tist|ce)\b|\bapplied scientist\b/i, "Python,SQL,Statistics,Experimentation,scikit-learn"],
  "ML Engineer": [/\b(machine learning|ml|mlops) engineer\b/i, "Python,PyTorch,Docker,Kubernetes,MLOps"],
  "AI Engineer": [/\b(ai|genai|generative ai|llm|applied ai) engineer\b|\bengineer\b.*\b(ai|genai|llm)\b/i, "Python,LLMs,RAG,Evaluation,FastAPI"],
  "AI Consultant": [/\b(ai|genai|generative ai|artificial intelligence) consult(ant|ing)\b|\bconsultant\b.*\b(ai|genai)\b/i, "LLMs,Evaluation,AI Governance,Stakeholder Management"],
  "Data Consultant": [/\b(data|analytics|bi) consult(ant|ing)\b|\bconsultant\b.*\b(data|analytics)\b/i, "SQL,Power BI,Data Modeling,Stakeholder Management"]
};
export const terms = {
  SQL:/\bsql\b/i, Python:/\bpython\b/i, Excel:/\bexcel\b/i, "Power BI":/\bpower\s?bi\b/i,
  Tableau:/\btableau\b/i, Statistics:/\bstatistic(al|s)\b/i, Experimentation:/\bexperimentation\b|\ba\/b test/i,
  "scikit-learn":/scikit.learn|\bsklearn\b/i, PyTorch:/\bpytorch\b/i, TensorFlow:/\btensorflow\b/i,
  Docker:/\bdocker\b/i, Kubernetes:/\bkubernetes\b/i, MLOps:/\bmlops\b/i, LLMs:/\bllms?\b|large language model/i,
  RAG:/\brag\b|retrieval.augmented generation/i, Evaluation:/\bevaluation\b/i, FastAPI:/\bfastapi\b/i,
  "AI Governance":/ai governance|responsible ai/i, "Stakeholder Management":/stakeholder/i,
  "Data Modeling":/data modell?ing/i, Spark:/\bspark\b/i, Databricks:/\bdatabricks\b/i,
  Snowflake:/\bsnowflake\b/i, AWS:/\baws\b/i, Azure:/\bazure\b/i, GCP:/\bgcp\b|google cloud/i,
  Git:/\bgit\b/i, dbt:/\bdbt\b/i, Airflow:/\bairflow\b/i, LangChain:/\blangchain\b/i,
  Looker:/\blooker\b/i, "Data Visualization":/data visuali[sz]ation/i, "Agentic AI":/agentic|ai agents/i,
  "Prompt Engineering":/prompt engineering/i, "Data Governance":/data governance/i
};
export const india = /\b(india|bengaluru|bangalore|hyderabad|mumbai|pune|chennai|delhi|noida|gurugram|gurgaon|kolkata|ahmedabad|kochi|trivandrum|jaipur|coimbatore|chandigarh|indore|remote.in)\b/i;
