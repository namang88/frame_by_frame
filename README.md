# Amagi Gaia Dashboard

A web-based application for managing and displaying technical information from the Amagi Gaia system. This dashboard provides a comprehensive view of accounts, channels, platforms, distributions, and SSAI data with aggregated metrics and detailed information panels.

## Features

- **Account Management**: View all Amagi Gaia accounts with aggregated metrics
- **Real-time Data**: Fetch data from Amagi Gaia API with manual refresh capability
- **Detailed Views**: Click on accounts to see comprehensive details in a right-side panel
- **Entity Lists**: View detailed lists of channels, distributions, platforms, and SSAI for each account
- **Search & Pagination**: Search through accounts and paginate results
- **Data Export**: Export account data to CSV format
- **Responsive Design**: Modern UI built with Next.js and Tailwind CSS

## Tech Stack

- **Frontend**: Next.js 14 (App Router), React, TypeScript, Tailwind CSS
- **Backend**: Next.js API Routes
- **Database**: SQLite with Prisma ORM
- **API Integration**: Amagi Gaia REST API
- **Authentication**: API Key-based authentication with team headers

## Prerequisites

- Node.js 18+ 
- npm or yarn
- Amagi Gaia API credentials

## Installation

1. **Clone the repository**
   ```bash
   git clone <repository-url>
   cd amagi-gaia-dashboard
   ```

2. **Install dependencies**
   ```bash
   npm install
   ```

3. **Set up environment variables**
   Create a `.env.local` file in the root directory:
   ```env
   DATABASE_URL="file:./dev.db"
   GAIA_API_BASE_URL="https://api.nandi.iota.amagi.tv/aihack"
   GAIA_API_TOKEN="your_api_token_here"
   GAIA_TEAM_HEADER="your_team_header_here"
   OPENAI_API_KEY="your_openai_key_here"
   
   # For client-side access
   NEXT_PUBLIC_GAIA_API_TOKEN="your_api_token_here"
   NEXT_PUBLIC_GAIA_TEAM_HEADER="your_team_header_here"
   ```

4. **Set up the database**
   ```bash
   npx prisma generate
   npx prisma db push
   ```

5. **Start the development server**
   ```bash
   npm run dev
   ```

6. **Open your browser**
   Navigate to [http://localhost:3000](http://localhost:3000)

## Usage

### Main Dashboard
- View all accounts in a table format with aggregated metrics
- Use the search bar to filter accounts by name or domain
- Click on any account row to view detailed information

### Account Details Panel
- **Overview Tab**: View account metadata, descriptions, and basic information
- **Channels Tab**: See all channels associated with the account
- **Distributions Tab**: View distribution details with platform information
- **Platforms Tab**: List platforms associated with the account
- **SSAI Tab**: Display SSAI distribution information

### Data Synchronization
- Click the "Sync Data" button to refresh all data from the Gaia API
- Individual sync options available for specific entity types
- Data is cached for performance optimization

### Export Data
- Use the "Export CSV" button to download account data in CSV format

## API Endpoints

### Internal API Routes
- `GET /api/accounts` - Get paginated account summaries
- `GET /api/accounts/[amgId]/channels` - Get channels for specific account
- `GET /api/accounts/[amgId]/distributions` - Get distributions for specific account
- `GET /api/accounts/[amgId]/platforms` - Get platforms for specific account
- `GET /api/accounts/[amgId]/ssai` - Get SSAI for specific account
- `POST /api/sync` - Trigger full data synchronization
- `POST /api/sync/[entity]` - Sync specific entity type

### External API Integration
- Amagi Gaia API with authentication via `apikey` and `x-team-id` headers
- Pagination support for large datasets
- Error handling and retry mechanisms

## Database Schema

The application uses the following Prisma models:
- **Account**: Core account information with AMG ID
- **Channel**: Channel details linked to accounts
- **Platform**: Platform information
- **Distribution**: Distribution details linking channels and platforms
- **SSAI**: SSAI distribution information
- **DataSync**: Sync tracking and metadata

## Development

### Project Structure
```
├── app/                    # Next.js App Router
│   ├── api/               # API routes
│   ├── globals.css        # Global styles
│   └── page.tsx           # Main dashboard page
├── components/            # React components
├── lib/                   # Utility libraries
│   ├── database.ts        # Database operations
│   ├── gaia-api.ts        # Gaia API integration
│   └── utils.ts           # Utility functions
├── prisma/                # Database schema and migrations
└── public/                # Static assets
```

### Available Scripts
- `npm run dev` - Start development server
- `npm run build` - Build for production
- `npm run start` - Start production server
- `npm run lint` - Run ESLint
- `npx prisma studio` - Open Prisma Studio for database management

## Configuration

### Environment Variables
- `DATABASE_URL`: SQLite database connection string
- `GAIA_API_BASE_URL`: Base URL for Amagi Gaia API
- `GAIA_API_TOKEN`: API token for authentication
- `GAIA_TEAM_HEADER`: Team header for API requests
- `OPENAI_API_KEY`: OpenAI API key for future AI features

### Database Configuration
The application uses SQLite for local development. For production, consider using PostgreSQL or MySQL by updating the `DATABASE_URL` and running appropriate migrations.

## Performance Optimizations

- **Caching**: In-memory caching for account summaries
- **Batch Processing**: Optimized data synchronization for large datasets
- **Pagination**: Efficient data loading with pagination support
- **Database Indexing**: Proper indexing on frequently queried fields

## Future Enhancements

- AI-powered insights using OpenAI integration
- Advanced filtering and sorting capabilities
- Real-time data updates
- User authentication and authorization
- Advanced analytics and reporting
- Mobile-responsive design improvements

## Troubleshooting

### Common Issues

1. **No accounts displayed**
   - Check API credentials in `.env.local`
   - Verify network connectivity to Gaia API
   - Run data synchronization manually

2. **Database errors**
   - Run `npx prisma generate` to regenerate Prisma client
   - Check database file permissions
   - Verify `DATABASE_URL` in environment variables

3. **API timeout errors**
   - Check API endpoint availability
   - Verify authentication headers
   - Consider implementing retry logic

## Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Add tests if applicable
5. Submit a pull request

## License

This project is proprietary and confidential. All rights reserved.

## Support

For technical support or questions, please contact the development team or refer to the Amagi Gaia API documentation. 