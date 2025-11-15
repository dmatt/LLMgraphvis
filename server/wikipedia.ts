// Wikipedia API integration for fetching random and search articles

interface WikipediaPageResponse {
  parse?: {
    title?: string;
    text?: {
      '*': string;
    };
  };
  error?: {
    code: string;
    info: string;
  };
}

interface WikipediaRandomResponse {
  query?: {
    random?: Array<{
      id: number;
      title: string;
    }>;
  };
}

/**
 * Fetches a random Wikipedia article
 * @returns The article title and plain text content
 */
export async function getRandomWikipediaArticle(): Promise<{ title: string; content: string }> {
  try {
    // First, get a random article title
    const randomResponse = await fetch(
      'https://en.wikipedia.org/w/api.php?action=query&format=json&list=random&rnnamespace=0&rnlimit=1'
    );
    
    if (!randomResponse.ok) {
      throw new Error(`Failed to fetch random article: ${randomResponse.statusText}`);
    }
    
    const randomData: WikipediaRandomResponse = await randomResponse.json();
    const randomPage = randomData?.query?.random?.[0];
    
    if (!randomPage) {
      throw new Error('No random article found');
    }
    
    const title = randomPage.title;
    console.log(`Fetching Wikipedia article: ${title}`);
    
    // Fetch the article content using the extract API for plain text
    const extractUrl = `https://en.wikipedia.org/w/api.php?` + 
      new URLSearchParams({
        action: 'query',
        format: 'json',
        prop: 'extracts',
        exintro: 'false',
        explaintext: 'true',
        titles: title,
      });
    
    const contentResponse = await fetch(extractUrl);
    
    if (!contentResponse.ok) {
      throw new Error(`Failed to fetch article content: ${contentResponse.statusText}`);
    }
    
    const contentData = await contentResponse.json();
    const pages = contentData?.query?.pages;
    const pageId = Object.keys(pages || {})[0];
    const extract = pages?.[pageId]?.extract;
    
    if (!extract) {
      throw new Error('No article content found');
    }
    
    // Clean and format the text
    let cleanedContent = extract
      // Remove excessive whitespace
      .replace(/\n{3,}/g, '\n\n')
      // Trim very long articles to a reasonable length for extraction
      .substring(0, 8000);
    
    // If the article was truncated, add ellipsis
    if (extract.length > 8000) {
      cleanedContent += '...';
    }
    
    // Prepend title to content for better context
    const fullContent = `# ${title}\n\n${cleanedContent}`;
    
    console.log(`Successfully fetched Wikipedia article: ${title} (${fullContent.length} chars)`);
    
    return {
      title,
      content: fullContent
    };
    
  } catch (error) {
    console.error('Error fetching Wikipedia article:', error);
    
    // Return a fallback article if Wikipedia is unavailable
    return {
      title: 'Sample Article',
      content: getFallbackArticle()
    };
  }
}

/**
 * Returns a fallback article if Wikipedia API is unavailable
 */
/**
 * Searches for a Wikipedia article by term
 * @param searchTerm The term to search for
 * @returns The article title and plain text content
 */
export async function searchWikipediaArticle(searchTerm: string): Promise<{ title: string; content: string }> {
  try {
    console.log(`Searching Wikipedia for: ${searchTerm}`);
    
    // First, search for the article
    const searchUrl = `https://en.wikipedia.org/w/api.php?` + 
      new URLSearchParams({
        action: 'opensearch',
        search: searchTerm,
        limit: '1',
        format: 'json'
      });
    
    const searchResponse = await fetch(searchUrl);
    
    if (!searchResponse.ok) {
      throw new Error(`Failed to search Wikipedia: ${searchResponse.statusText}`);
    }
    
    const searchData = await searchResponse.json();
    const titles = searchData[1] || [];
    
    if (titles.length === 0) {
      console.log(`No Wikipedia article found for: ${searchTerm}`);
      // Return a message indicating no article was found
      return {
        title: searchTerm,
        content: `# ${searchTerm}\n\nNo Wikipedia article found for "${searchTerm}". The term might be too specific or not have a dedicated Wikipedia page. Try searching for a more general term or a different spelling.`
      };
    }
    
    const title = titles[0];
    console.log(`Found Wikipedia article: ${title}`);
    
    // Fetch the article content using the extract API
    const extractUrl = `https://en.wikipedia.org/w/api.php?` + 
      new URLSearchParams({
        action: 'query',
        format: 'json',
        prop: 'extracts',
        exintro: 'false',
        explaintext: 'true',
        titles: title,
      });
    
    const contentResponse = await fetch(extractUrl);
    
    if (!contentResponse.ok) {
      throw new Error(`Failed to fetch article content: ${contentResponse.statusText}`);
    }
    
    const contentData = await contentResponse.json();
    const pages = contentData?.query?.pages;
    const pageId = Object.keys(pages || {})[0];
    const extract = pages?.[pageId]?.extract;
    
    if (!extract) {
      return {
        title: title,
        content: `# ${title}\n\nArticle found but content could not be extracted. This might be a disambiguation page or a redirect.`
      };
    }
    
    // Clean and format the text
    let cleanedContent = extract
      // Remove excessive whitespace
      .replace(/\n{3,}/g, '\n\n')
      // Trim to a reasonable length for extraction
      .substring(0, 6000); // Slightly shorter for search results
    
    // If the article was truncated, add ellipsis
    if (extract.length > 6000) {
      cleanedContent += '...';
    }
    
    // Prepend title to content for better context
    const fullContent = `# ${title}\n\n${cleanedContent}`;
    
    console.log(`Successfully fetched Wikipedia article: ${title} (${fullContent.length} chars)`);
    
    return {
      title,
      content: fullContent
    };
    
  } catch (error) {
    console.error('Error searching Wikipedia article:', error);
    
    // Return an error message
    return {
      title: searchTerm,
      content: `# ${searchTerm}\n\nError fetching Wikipedia article. The Wikipedia API might be temporarily unavailable. Please try again later.`
    };
  }
}

function getFallbackArticle(): string {
  const articles = [
    `# Artificial Intelligence

Artificial Intelligence (AI) refers to the simulation of human intelligence in machines that are programmed to think like humans and mimic their actions. The term may also be applied to any machine that exhibits traits associated with a human mind such as learning and problem-solving.

The field of AI research was founded at a workshop at Dartmouth College in 1956. John McCarthy coined the term "artificial intelligence" and is considered one of the founding fathers of AI alongside Marvin Minsky, Allen Newell, and Herbert Simon.

AI has evolved significantly since its inception. Early AI research in the 1950s and 1960s focused on problem solving and symbolic methods. In the 1980s, machine learning became popular. Deep learning, a subset of machine learning, has driven many recent advances in AI, particularly in areas like computer vision, natural language processing, and game playing.

Major technology companies like Google, Microsoft, Amazon, and OpenAI are leading the development of AI technologies. Applications include virtual assistants, autonomous vehicles, medical diagnosis, and content generation. The development of ChatGPT and other large language models has brought AI capabilities to mainstream users.

Ethical considerations around AI include concerns about job displacement, privacy, bias in AI systems, and the long-term impact on society. Researchers and policymakers are working to address these challenges while promoting beneficial AI development.`,

    `# Climate Change

Climate change refers to long-term shifts in global temperatures and weather patterns. While climate variations are natural, scientific evidence shows that human activities have been the dominant driver of climate change since the mid-20th century.

The primary cause of current climate change is the emission of greenhouse gases, particularly carbon dioxide from burning fossil fuels. Other contributors include deforestation, industrial processes, and agricultural practices. These activities trap heat in Earth's atmosphere, leading to global warming.

The Intergovernmental Panel on Climate Change (IPCC) was established in 1988 by the United Nations to assess climate science. Scientists from around the world contribute to IPCC reports, which provide comprehensive assessments of climate change, its impacts, and potential solutions.

Effects of climate change include rising sea levels, melting glaciers, more frequent extreme weather events, changes in precipitation patterns, and shifts in ecosystems. These changes impact agriculture, water resources, human health, and economic systems globally.

Solutions to climate change involve both mitigation and adaptation strategies. Mitigation includes transitioning to renewable energy sources like solar and wind power, improving energy efficiency, and developing carbon capture technologies. Adaptation involves preparing for climate impacts through infrastructure improvements and sustainable practices.

The Paris Agreement, adopted in 2015, represents a global commitment to limit global warming to well below 2 degrees Celsius above pre-industrial levels. Countries worldwide are implementing policies to reduce emissions and achieve net-zero carbon goals.`,

    `# Quantum Computing

Quantum computing is a revolutionary approach to computation that harnesses the principles of quantum mechanics to process information in fundamentally new ways. Unlike classical computers that use bits representing either 0 or 1, quantum computers use quantum bits or qubits that can exist in superposition of multiple states simultaneously.

The concept of quantum computing was first proposed by physicist Paul Benioff in 1980 and further developed by Richard Feynman and David Deutsch. These pioneers recognized that quantum systems could perform certain calculations exponentially faster than classical computers.

Key quantum phenomena utilized in quantum computing include superposition, entanglement, and quantum interference. Superposition allows qubits to be in multiple states at once. Entanglement creates correlations between qubits that enable parallel processing. Quantum interference amplifies correct answers while canceling out wrong ones.

Major players in quantum computing development include IBM, Google, Microsoft, and various startups. In 2019, Google claimed to achieve quantum supremacy by performing a calculation in 200 seconds that would take classical supercomputers thousands of years. IBM, Rigetti Computing, and other companies offer cloud access to quantum computers.

Applications of quantum computing include drug discovery, cryptography, financial modeling, weather prediction, and optimization problems. Quantum computers could revolutionize fields requiring complex molecular simulations or solving problems with vast numbers of variables.

Challenges in quantum computing include maintaining quantum coherence, error correction, and scaling up the number of qubits. Current quantum computers require extremely low temperatures near absolute zero and sophisticated error correction techniques. Researchers are working on various qubit technologies including superconducting circuits, trapped ions, and topological qubits.`
  ];
  
  // Return a random fallback article
  return articles[Math.floor(Math.random() * articles.length)];
}